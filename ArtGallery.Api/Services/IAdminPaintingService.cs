using ArtGallery.Api.DTOs;

namespace ArtGallery.Api.Services;

public interface IAdminPaintingService
{
    Task<IReadOnlyList<AdminPaintingResponse>> GetAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<AdminCategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken);
    Task<AdminPaintingResponse?> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<AdminPaintingResponse> CreateAsync(AdminPaintingRequest request, CancellationToken cancellationToken);
    Task<AdminPaintingResponse?> UpdateAsync(Guid id, AdminPaintingRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);
}
