using System.ComponentModel.DataAnnotations;

namespace ArtGallery.Api.DTOs;

public sealed record AdminSiteSettingsRequest
{
    [Required, StringLength(120, MinimumLength = 1)]
    public required string ShopName { get; init; }

    [Required, StringLength(120, MinimumLength = 1)]
    public required string ArtistName { get; init; }

    [StringLength(4000)]
    public string? ArtistBio { get; init; }

    [Url, StringLength(2048)]
    public string? ArtistPhotoUrl { get; init; }

    [Url, StringLength(2048)]
    public string? LogoUrl { get; init; }

    [RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string? PrimaryColor { get; init; }

    [EmailAddress, StringLength(254)]
    public string? ContactEmail { get; init; }

    [StringLength(1000)]
    public string? BankAccountInfo { get; init; }

    [StringLength(4000)]
    public string? ReturnPolicy { get; init; }

    [Range(typeof(decimal), "0", "9999999999.99", ParseLimitsInInvariantCulture = true, ConvertValueInInvariantCulture = true)]
    public decimal FlatShippingFee { get; init; }

    [Range(1, 1440)]
    public int ReservationMinutes { get; init; }
}

public sealed record AdminSiteSettingsResponse(
    string ShopName,
    string ArtistName,
    string? ArtistBio,
    string? ArtistPhotoUrl,
    string? LogoUrl,
    string? PrimaryColor,
    string? ContactEmail,
    string? BankAccountInfo,
    string? ReturnPolicy,
    decimal FlatShippingFee,
    int ReservationMinutes);

public sealed record PublicSiteSettingsResponse(
    string ShopName,
    string ArtistName,
    string? ArtistBio,
    string? ArtistPhotoUrl,
    string? LogoUrl,
    string? PrimaryColor,
    string? ContactEmail,
    string? ReturnPolicy,
    decimal FlatShippingFee,
    int ReservationMinutes);
