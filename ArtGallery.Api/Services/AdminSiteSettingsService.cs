using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Services;

public sealed class AdminSiteSettingsService(ArtGalleryDbContext dbContext) : IAdminSiteSettingsService
{
    public async Task<AdminSiteSettingsResponse?> GetAsync(CancellationToken cancellationToken)
    {
        var settings = await dbContext.SiteSettings
            .AsNoTracking()
            .SingleOrDefaultAsync(x => x.Id == 1, cancellationToken);
        return settings is null ? null : Map(settings);
    }

    public async Task<AdminSiteSettingsResponse?> UpdateAsync(
        AdminSiteSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var settings = await dbContext.SiteSettings
            .SingleOrDefaultAsync(x => x.Id == 1, cancellationToken);
        if (settings is null)
        {
            return null;
        }

        settings.ShopName = request.ShopName.Trim();
        settings.ArtistName = request.ArtistName.Trim();
        settings.ArtistBio = Normalize(request.ArtistBio);
        settings.ArtistPhotoUrl = Normalize(request.ArtistPhotoUrl);
        settings.LogoUrl = Normalize(request.LogoUrl);
        settings.PrimaryColor = Normalize(request.PrimaryColor);
        settings.ContactEmail = Normalize(request.ContactEmail);
        settings.BankAccountInfo = Normalize(request.BankAccountInfo);
        settings.ReturnPolicy = Normalize(request.ReturnPolicy);
        settings.FlatShippingFee = request.FlatShippingFee;
        settings.ReservationMinutes = request.ReservationMinutes;

        await dbContext.SaveChangesAsync(cancellationToken);
        return Map(settings);
    }

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static AdminSiteSettingsResponse Map(ArtGallery.Api.Models.SiteSettings settings) =>
        new(
            settings.ShopName,
            settings.ArtistName,
            settings.ArtistBio,
            settings.ArtistPhotoUrl,
            settings.LogoUrl,
            settings.PrimaryColor,
            settings.ContactEmail,
            settings.BankAccountInfo,
            settings.ReturnPolicy,
            settings.FlatShippingFee,
            settings.ReservationMinutes);
}
