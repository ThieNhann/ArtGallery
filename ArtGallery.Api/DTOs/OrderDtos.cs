using System.ComponentModel.DataAnnotations;
using ArtGallery.Api.Models;

namespace ArtGallery.Api.DTOs;

public sealed record CreateOrderRequest(
    [property: Required, StringLength(1000, MinimumLength = 5)] string ShippingAddress,
    [property: Required, StringLength(120, MinimumLength = 1)] string ContactName,
    [property: Required, EmailAddress, StringLength(254)] string ContactEmail,
    [property: Required, Phone, StringLength(32)] string ContactPhone,
    [property: Required, EnumDataType(typeof(PaymentMethod))] PaymentMethod? PaymentMethod);

public sealed record OrderResponse(
    Guid Id,
    decimal Subtotal,
    decimal ShippingFee,
    decimal Total,
    PaymentMethod PaymentMethod,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    string ShippingAddress,
    string ContactName,
    string ContactEmail,
    string ContactPhone,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReservedUntil,
    string? BankAccountInfo,
    IReadOnlyList<OrderItemResponse> Items);

public sealed record OrderItemResponse(
    Guid? PaintingId,
    string PaintingTitle,
    decimal PriceAtPurchase);

public sealed record CreateOrderResult(OrderResponse? Order, CreateOrderStatus Status);

public sealed record OrderOperationResult(OrderResponse? Order, OrderOperationStatus Status);

public sealed record UpdateOrderStatusRequest(
    [property: EnumDataType(typeof(OrderStatus))] OrderStatus Status);

public enum CreateOrderStatus
{
    Success,
    CartEmpty,
    PaintingUnavailable,
    Conflict,
    InvalidPaymentMethod,
    InvalidRequest
}

public enum OrderOperationStatus
{
    Success,
    NotFound,
    InvalidTransition,
    Conflict,
    ReservationExpired
}
