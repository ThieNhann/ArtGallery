using ArtGallery.Api.DTOs;

namespace ArtGallery.Api.Services;

public interface ICartService
{
    Task<CartResponse> GetAsync(string userId, CancellationToken cancellationToken);
    Task<CartOperationResult> AddAsync(
        string userId,
        Guid paintingId,
        CancellationToken cancellationToken);
    Task<bool> RemoveAsync(
        string userId,
        Guid paintingId,
        CancellationToken cancellationToken);
    Task ClearAsync(string userId, CancellationToken cancellationToken);
}

public sealed record CartOperationResult(
    CartResponse? Cart,
    CartOperationStatus Status);

public enum CartOperationStatus
{
    Success,
    NotFound,
    Unavailable,
    Conflict
}
