using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Services;

public sealed class OrderService(ArtGalleryDbContext dbContext) : IOrderService
{
    public async Task<CreateOrderResult> CreateFromCartAsync(
        string userId,
        CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        if (request.PaymentMethod is not PaymentMethod paymentMethod ||
            !Enum.IsDefined(paymentMethod))
        {
            return new CreateOrderResult(null, CreateOrderStatus.InvalidPaymentMethod);
        }

        if (string.IsNullOrWhiteSpace(request.ShippingAddress) ||
            string.IsNullOrWhiteSpace(request.ContactName) ||
            string.IsNullOrWhiteSpace(request.ContactEmail) ||
            string.IsNullOrWhiteSpace(request.ContactPhone))
        {
            return new CreateOrderResult(null, CreateOrderStatus.InvalidRequest);
        }

        await using var transaction = await dbContext.Database
            .BeginTransactionAsync(cancellationToken);

        var cart = await dbContext.Carts
            .Include(x => x.Items)
            .ThenInclude(x => x.Painting)
            .SingleOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (cart is null || cart.Items.Count == 0)
        {
            return new CreateOrderResult(null, CreateOrderStatus.CartEmpty);
        }

        if (cart.Items.Any(x => x.Painting.Status != PaintingStatus.Available))
        {
            return new CreateOrderResult(null, CreateOrderStatus.PaintingUnavailable);
        }

        var settings = await dbContext.SiteSettings
            .SingleOrDefaultAsync(x => x.Id == 1, cancellationToken);

        if (settings is null)
        {
            throw new InvalidOperationException("Site settings row with Id = 1 is missing.");
        }

        var now = DateTimeOffset.UtcNow;
        var isBankTransfer = paymentMethod == PaymentMethod.BankTransfer;
        var items = cart.Items.Select(cartItem =>
        {
            cartItem.Painting.Status = PaintingStatus.Reserved;
            return new OrderItem
            {
                PaintingId = cartItem.PaintingId,
                PaintingTitleAtPurchase = cartItem.Painting.Title,
                PriceAtPurchase = cartItem.Painting.Price
            };
        }).ToArray();

        var subtotal = items.Sum(x => x.PriceAtPurchase);
        var order = new Order
        {
            UserId = userId,
            Total = subtotal + settings.FlatShippingFee,
            ShippingFee = settings.FlatShippingFee,
            PaymentMethod = paymentMethod,
            ShippingAddress = request.ShippingAddress.Trim(),
            ContactName = request.ContactName.Trim(),
            ContactEmail = request.ContactEmail.Trim(),
            ContactPhone = request.ContactPhone.Trim(),
            CreatedAt = now,
            ReservedUntil = isBankTransfer
                ? now.AddMinutes(settings.ReservationMinutes)
                : null,
            Items = items
        };

        dbContext.Orders.Add(order);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return new CreateOrderResult(null, CreateOrderStatus.Conflict);
        }

        await dbContext.CartItems
            .Where(x => x.CartId == cart.Id)
            .ExecuteDeleteAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new CreateOrderResult(
            Map(order, settings.BankAccountInfo),
            CreateOrderStatus.Success);
    }

    public async Task<IReadOnlyList<OrderResponse>> GetMineAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);

        return orders.Select(x => Map(x, null)).ToArray();
    }

    public async Task<IReadOnlyList<OrderResponse>> GetAllAsync(
        CancellationToken cancellationToken)
    {
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);

        return orders.Select(x => Map(x, null)).ToArray();
    }

    public async Task<OrderResponse?> GetMineAsync(
        string userId,
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var order = await dbContext.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .SingleOrDefaultAsync(
                x => x.Id == orderId && x.UserId == userId,
                cancellationToken);

        return order is null ? null : Map(order, null);
    }

    public async Task<OrderOperationResult> ConfirmBankTransferAsync(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database
            .BeginTransactionAsync(cancellationToken);

        var order = await GetTrackedOrderAsync(orderId, cancellationToken);
        if (order is null)
        {
            return new OrderOperationResult(null, OrderOperationStatus.NotFound);
        }

        if (order.PaymentMethod != PaymentMethod.BankTransfer ||
            order.Status != OrderStatus.Pending ||
            order.PaymentStatus != PaymentStatus.Unpaid)
        {
            return new OrderOperationResult(null, OrderOperationStatus.InvalidTransition);
        }

        if (order.ReservedUntil is not DateTimeOffset reservedUntil ||
            reservedUntil <= DateTimeOffset.UtcNow)
        {
            if (!TrySetPaintingStatus(order, PaintingStatus.Reserved, PaintingStatus.Available))
            {
                return new OrderOperationResult(null, OrderOperationStatus.Conflict);
            }

            order.Status = OrderStatus.Cancelled;
            order.ReservedUntil = null;
            if (!await SaveOrderAsync(cancellationToken))
            {
                return new OrderOperationResult(null, OrderOperationStatus.Conflict);
            }

            await transaction.CommitAsync(cancellationToken);
            return new OrderOperationResult(
                Map(order, null),
                OrderOperationStatus.ReservationExpired);
        }

        if (!TrySetPaintingStatus(order, PaintingStatus.Reserved, PaintingStatus.Sold))
        {
            return new OrderOperationResult(null, OrderOperationStatus.Conflict);
        }

        order.PaymentStatus = PaymentStatus.Paid;
        order.Status = OrderStatus.Paid;
        order.ReservedUntil = null;
        if (!await SaveOrderAsync(cancellationToken))
        {
            return new OrderOperationResult(null, OrderOperationStatus.Conflict);
        }

        await transaction.CommitAsync(cancellationToken);
        return new OrderOperationResult(Map(order, null), OrderOperationStatus.Success);
    }

    public async Task<OrderOperationResult> UpdateStatusAsync(
        Guid orderId,
        OrderStatus status,
        CancellationToken cancellationToken)
    {
        await using var transaction = await dbContext.Database
            .BeginTransactionAsync(cancellationToken);

        var order = await GetTrackedOrderAsync(orderId, cancellationToken);
        if (order is null)
        {
            return new OrderOperationResult(null, OrderOperationStatus.NotFound);
        }

        var isCancellingPendingOrder =
            status == OrderStatus.Cancelled && order.Status == OrderStatus.Pending;
        var isAcceptingCodOrder =
            status == OrderStatus.Processing &&
            order.Status == OrderStatus.Pending &&
            order.PaymentMethod == PaymentMethod.CashOnDelivery;
        var isStartingPaidOrder =
            status == OrderStatus.Processing && order.Status == OrderStatus.Paid;
        var isShippingOrder =
            status == OrderStatus.Shipped && order.Status == OrderStatus.Processing;
        var isCompletingOrder =
            status == OrderStatus.Completed && order.Status == OrderStatus.Shipped;

        if (!isCancellingPendingOrder &&
            !isAcceptingCodOrder &&
            !isStartingPaidOrder &&
            !isShippingOrder &&
            !isCompletingOrder)
        {
            return new OrderOperationResult(null, OrderOperationStatus.InvalidTransition);
        }

        if (isCancellingPendingOrder)
        {
            if (!TrySetPaintingStatus(order, PaintingStatus.Reserved, PaintingStatus.Available))
            {
                return new OrderOperationResult(null, OrderOperationStatus.Conflict);
            }

            order.ReservedUntil = null;
        }
        else if (isAcceptingCodOrder)
        {
            if (!TrySetPaintingStatus(order, PaintingStatus.Reserved, PaintingStatus.Sold))
            {
                return new OrderOperationResult(null, OrderOperationStatus.Conflict);
            }
        }

        if (isCompletingOrder && order.PaymentMethod == PaymentMethod.CashOnDelivery)
        {
            order.PaymentStatus = PaymentStatus.Paid;
        }

        order.Status = status;
        if (!await SaveOrderAsync(cancellationToken))
        {
            return new OrderOperationResult(null, OrderOperationStatus.Conflict);
        }

        await transaction.CommitAsync(cancellationToken);
        return new OrderOperationResult(Map(order, null), OrderOperationStatus.Success);
    }

    public async Task<int> ExpirePendingBankTransfersAsync(CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var expiredOrderIds = await dbContext.Orders
            .AsNoTracking()
            .Where(x =>
                x.Status == OrderStatus.Pending &&
                x.PaymentMethod == PaymentMethod.BankTransfer &&
                x.ReservedUntil <= now)
            .Select(x => x.Id)
            .ToArrayAsync(cancellationToken);

        var expiredCount = 0;
        foreach (var orderId in expiredOrderIds)
        {
            var result = await UpdateStatusAsync(orderId, OrderStatus.Cancelled, cancellationToken);
            if (result.Status == OrderOperationStatus.Success)
            {
                expiredCount++;
            }
        }

        return expiredCount;
    }

    private Task<Order?> GetTrackedOrderAsync(Guid orderId, CancellationToken cancellationToken) =>
        dbContext.Orders
            .Include(x => x.Items)
            .ThenInclude(x => x.Painting)
            .SingleOrDefaultAsync(x => x.Id == orderId, cancellationToken);

    private static bool TrySetPaintingStatus(
        Order order,
        PaintingStatus expected,
        PaintingStatus next)
    {
        if (order.Items.Count == 0 ||
            (next == PaintingStatus.Sold && order.Items.Any(x => x.Painting is null)))
        {
            return false;
        }

        var paintings = order.Items
            .Where(x => x.Painting is not null)
            .Select(x => x.Painting!)
            .ToArray();

        if (paintings.Any(x => x.Status != expected))
        {
            return false;
        }

        foreach (var painting in paintings)
        {
            painting.Status = next;
        }

        return true;
    }

    private async Task<bool> SaveOrderAsync(CancellationToken cancellationToken)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }

    private static OrderResponse Map(Order order, string? bankAccountInfo)
    {
        var items = order.Items
            .Select(x => new OrderItemResponse(
                x.PaintingId,
                x.PaintingTitleAtPurchase,
                x.PriceAtPurchase))
            .ToArray();

        return new OrderResponse(
            order.Id,
            items.Sum(x => x.PriceAtPurchase),
            order.ShippingFee,
            order.Total,
            order.PaymentMethod,
            order.Status,
            order.PaymentStatus,
            order.ShippingAddress,
            order.ContactName,
            order.ContactEmail,
            order.ContactPhone,
            order.CreatedAt,
            order.ReservedUntil,
            order.PaymentMethod == PaymentMethod.BankTransfer ? bankAccountInfo : null,
            items);
    }
}
