using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Services;

public sealed class CartService(ArtGalleryDbContext dbContext) : ICartService
{
    public async Task<CartResponse> GetAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var cart = await GetOrCreateCartAsync(userId, cancellationToken);
        await dbContext.Entry(cart)
            .Collection(x => x.Items)
            .Query()
            .Include(x => x.Painting)
            .ThenInclude(x => x.Images)
            .Include(x => x.Painting.Category)
            .LoadAsync(cancellationToken);

        return Map(cart);
    }

    public async Task<CartOperationResult> AddAsync(
        string userId,
        Guid paintingId,
        CancellationToken cancellationToken)
    {
        var painting = await dbContext.Paintings
            .Include(x => x.Category)
            .Include(x => x.Images)
            .SingleOrDefaultAsync(x => x.Id == paintingId, cancellationToken);

        if (painting is null)
        {
            return new CartOperationResult(null, CartOperationStatus.NotFound);
        }

        if (painting.Status != PaintingStatus.Available)
        {
            return new CartOperationResult(null, CartOperationStatus.Unavailable);
        }

        var cart = await GetOrCreateCartAsync(userId, cancellationToken);
        var existing = await dbContext.CartItems
            .AnyAsync(x => x.CartId == cart.Id && x.PaintingId == paintingId, cancellationToken);

        if (!existing)
        {
            dbContext.CartItems.Add(new CartItem
            {
                CartId = cart.Id,
                PaintingId = paintingId
            });

            try
            {
                await dbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new CartOperationResult(null, CartOperationStatus.Conflict);
            }
        }

        return new CartOperationResult(
            await GetAsync(userId, cancellationToken),
            CartOperationStatus.Success);
    }

    public async Task<bool> RemoveAsync(
        string userId,
        Guid paintingId,
        CancellationToken cancellationToken)
    {
        var cart = await dbContext.Carts
            .SingleOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (cart is null)
        {
            return false;
        }

        var item = await dbContext.CartItems
            .SingleOrDefaultAsync(
                x => x.CartId == cart.Id && x.PaintingId == paintingId,
                cancellationToken);

        if (item is null)
        {
            return false;
        }

        dbContext.CartItems.Remove(item);
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task ClearAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var cart = await dbContext.Carts
            .SingleOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (cart is null)
        {
            return;
        }

        await dbContext.CartItems
            .Where(x => x.CartId == cart.Id)
            .ExecuteDeleteAsync(cancellationToken);
    }

    private async Task<Cart> GetOrCreateCartAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var cart = await dbContext.Carts
            .Include(x => x.Items)
            .SingleOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (cart is not null)
        {
            return cart;
        }

        cart = new Cart { UserId = userId };
        dbContext.Carts.Add(cart);
        await dbContext.SaveChangesAsync(cancellationToken);
        return cart;
    }

    private static CartResponse Map(Cart cart)
    {
        var items = cart.Items
            .Where(x => x.Painting.Status == PaintingStatus.Available)
            .Select(x => new CartItemResponse(
                x.Id,
                x.PaintingId,
                x.Painting.Title,
                x.Painting.Price,
                x.Painting.WidthCm,
                x.Painting.HeightCm,
                x.Painting.Medium,
                x.Painting.Year,
                x.Painting.Category?.Name,
                x.Painting.Images
                    .OrderBy(image => image.SortOrder)
                    .Select(image => image.ThumbUrl)
                    .FirstOrDefault()))
            .ToArray();

        return new CartResponse(cart.Id, items, items.Sum(x => x.Price));
    }
}
