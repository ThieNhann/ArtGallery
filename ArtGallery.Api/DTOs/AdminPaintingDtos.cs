using System.ComponentModel.DataAnnotations;
using ArtGallery.Api.Models;

namespace ArtGallery.Api.DTOs;

public sealed record AdminPaintingRequest
{
    [Required, StringLength(200, MinimumLength = 1)]
    public required string Title { get; init; }

    [StringLength(5000)]
    public string? Description { get; init; }

    [Range(typeof(decimal), "0.01", "9999999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)]
    public decimal Price { get; init; }

    [Range(typeof(decimal), "0.01", "9999999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)]
    public decimal WidthCm { get; init; }

    [Range(typeof(decimal), "0.01", "9999999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)]
    public decimal HeightCm { get; init; }

    [Required, StringLength(120, MinimumLength = 1)]
    public required string Medium { get; init; }

    [Range(1, 3000)]
    public int? Year { get; init; }

    public bool IsFramed { get; init; }
    public PaintingStatus Status { get; init; } = PaintingStatus.Available;
    public Guid? CategoryId { get; init; }
}

public sealed record AdminPaintingResponse(
    Guid Id,
    string Title,
    string? Description,
    decimal Price,
    decimal WidthCm,
    decimal HeightCm,
    string Medium,
    int? Year,
    bool IsFramed,
    PaintingStatus Status,
    Guid? CategoryId,
    string? CategoryName,
    string? ImageUrl,
    IReadOnlyList<PaintingImageResponse> Images);

public sealed record AdminCategoryResponse(Guid Id, string Name, string Slug);

public sealed record PaintingImageResponse(
    Guid Id,
    string ThumbUrl,
    string MediumUrl,
    string FullUrl,
    int Width,
    int Height,
    int SortOrder);

public sealed record PaintingImageOrderRequest(IReadOnlyList<Guid> ImageIds);
