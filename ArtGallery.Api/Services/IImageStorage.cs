namespace ArtGallery.Api.Services;

public interface IImageStorage
{
    Task<StoredPaintingImage> UploadAsync(Guid paintingId, Stream content, CancellationToken cancellationToken);
    Task DeleteAsync(string storageKey, CancellationToken cancellationToken);
}

public sealed record StoredPaintingImage(
    string StorageKey,
    string ThumbUrl,
    string MediumUrl,
    string FullUrl,
    int Width,
    int Height);

public sealed class ImageStorageException(string message, Exception? innerException = null)
    : Exception(message, innerException);
