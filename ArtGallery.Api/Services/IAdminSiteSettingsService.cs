using ArtGallery.Api.DTOs;

namespace ArtGallery.Api.Services;

public interface IAdminSiteSettingsService
{
    Task<AdminSiteSettingsResponse?> GetAsync(CancellationToken cancellationToken);
    Task<AdminSiteSettingsResponse?> UpdateAsync(
        AdminSiteSettingsRequest request,
        CancellationToken cancellationToken);
}
