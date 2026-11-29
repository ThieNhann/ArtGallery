namespace ArtGallery.Api.DTOs;

public sealed record CartResponse(
    Guid Id,
    IReadOnlyList<CartItemResponse> Items,
    decimal Subtotal);

public sealed record CartItemResponse(
    Guid Id,
    Guid PaintingId,
    string Title,
    decimal Price,
    decimal WidthCm,
    decimal HeightCm,
    string Medium,
    int? Year,
    string? CategoryName,
    string? ThumbnailUrl);

public sealed record AddCartItemRequest(Guid PaintingId);
