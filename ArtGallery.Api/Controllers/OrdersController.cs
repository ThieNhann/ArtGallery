using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Identity;
using ArtGallery.Api.Models;
using ArtGallery.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArtGallery.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public sealed class OrdersController(IOrderService orderService) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrderResponse>> Create(
        CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await orderService.CreateFromCartAsync(userId, request, cancellationToken);
        return result.Status switch
        {
            CreateOrderStatus.Success => CreatedAtAction(
                nameof(Get),
                new { orderId = result.Order!.Id },
                result.Order),
            CreateOrderStatus.CartEmpty => Conflict(new ProblemDetails
            {
                Title = "Cart is empty",
                Detail = "Add an available painting to your cart before placing an order.",
                Status = StatusCodes.Status409Conflict
            }),
            CreateOrderStatus.PaintingUnavailable => Conflict(new ProblemDetails
            {
                Title = "Painting unavailable",
                Detail = "One or more paintings in the cart are no longer available.",
                Status = StatusCodes.Status409Conflict
            }),
            CreateOrderStatus.InvalidPaymentMethod => BadRequest(new ProblemDetails
            {
                Title = "Invalid payment method",
                Detail = "Choose BankTransfer or CashOnDelivery.",
                Status = StatusCodes.Status400BadRequest
            }),
            CreateOrderStatus.InvalidRequest => BadRequest(new ProblemDetails
            {
                Title = "Invalid checkout details",
                Detail = "Provide a shipping address and complete contact information.",
                Status = StatusCodes.Status400BadRequest
            }),
            _ => Conflict(new ProblemDetails
            {
                Title = "Checkout conflict",
                Detail = "Another customer reserved a painting in your cart. Refresh the cart and try again.",
                Status = StatusCodes.Status409Conflict
            })
        };
    }

    [HttpGet]
    [ProducesResponseType<IReadOnlyList<OrderResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetMine(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await orderService.GetMineAsync(userId, cancellationToken));
    }

    [HttpGet("admin")]
    [Authorize(Roles = ApplicationRoles.Admin)]
    [ProducesResponseType<IReadOnlyList<OrderResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetAllForAdmin(
        CancellationToken cancellationToken) =>
        Ok(await orderService.GetAllAsync(cancellationToken));

    [HttpGet("{orderId:guid}")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderResponse>> Get(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var order = await orderService.GetMineAsync(userId, orderId, cancellationToken);
        return order is null ? NotFound() : Ok(order);
    }

    [HttpPost("{orderId:guid}/confirm-payment")]
    [Authorize(Roles = ApplicationRoles.Admin)]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrderResponse>> ConfirmBankTransfer(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var result = await orderService.ConfirmBankTransferAsync(orderId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPut("{orderId:guid}/status")]
    [Authorize(Roles = ApplicationRoles.Admin)]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrderResponse>> UpdateStatus(
        Guid orderId,
        UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        var result = await orderService.UpdateStatusAsync(orderId, request.Status, cancellationToken);
        return ToActionResult(result);
    }

    private ActionResult<OrderResponse> ToActionResult(OrderOperationResult result) =>
        result.Status switch
        {
            OrderOperationStatus.Success => Ok(result.Order),
            OrderOperationStatus.NotFound => NotFound(),
            OrderOperationStatus.ReservationExpired => Conflict(new ProblemDetails
            {
                Title = "Reservation expired",
                Detail = "The reservation expired before payment was confirmed.",
                Status = StatusCodes.Status409Conflict
            }),
            OrderOperationStatus.InvalidTransition => Conflict(new ProblemDetails
            {
                Title = "Invalid order transition",
                Detail = "The order cannot move to the requested state.",
                Status = StatusCodes.Status409Conflict
            }),
            _ => Conflict(new ProblemDetails
            {
                Title = "Order conflict",
                Detail = "The order or painting changed concurrently. Refresh and try again.",
                Status = StatusCodes.Status409Conflict
            })
        };

    private bool TryGetUserId(out string userId)
    {
        userId = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? string.Empty;
        return !string.IsNullOrWhiteSpace(userId);
    }
}
