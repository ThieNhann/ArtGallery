using ArtGallery.Api.DTOs;

namespace ArtGallery.Api.Services;

public interface IAdminPaintingService
{
    Task<IReadOnlyList<AdminPaintingResponse>> GetAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<AdminCategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken);
    Task<AdminPaintingResponse?> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<AdminPaintingResponse> CreateAsync(AdminPaintingRequest request, CancellationToken cancellationToken);
    Task<AdminPaintingResponse?> UpdateAsync(Guid id, AdminPaintingRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<PaintingImageResponse>?> UploadImagesAsync(Guid id, IReadOnlyList<IFormFile> files, CancellationToken cancellationToken);
    Task<bool> DeleteImageAsync(Guid paintingId, Guid imageId, CancellationToken cancellationToken);
    Task<bool> ReorderImagesAsync(Guid paintingId, IReadOnlyList<Guid> imageIds, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);
}
