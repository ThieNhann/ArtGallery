using CloudinaryDotNet;
using CloudinaryDotNet.Actions;

namespace ArtGallery.Api.Services;

public sealed class CloudinaryImageStorage(IConfiguration configuration) : IImageStorage
{
    private const string StoragePrefix = "artgallery/paintings";

    public async Task<StoredPaintingImage> UploadAsync(
        Guid paintingId,
        Stream content,
        CancellationToken cancellationToken)
    {
        var cloudinary = CreateClient();
        var publicId = $"{StoragePrefix}/{paintingId:N}/{Guid.NewGuid():N}";
        ImageUploadResult result;
        try
        {
            result = await cloudinary.UploadAsync(new ImageUploadParams
            {
                File = new FileDescription($"{Guid.NewGuid():N}.image", content),
                PublicId = publicId,
                Overwrite = false,
                UseFilename = false
            }, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception exception)
        {
            throw new ImageStorageException("Cloudinary could not upload the image.", exception);
        }

        if (result.Error is not null)
        {
            throw new ImageStorageException("Cloudinary could not upload the image.");
        }

        if (string.IsNullOrWhiteSpace(result.PublicId) || result.Width <= 0 || result.Height <= 0)
        {
            throw new ImageStorageException("Cloudinary returned incomplete image metadata.");
        }

        return new StoredPaintingImage(
            result.PublicId,
            BuildUrl(cloudinary, result.PublicId, 480),
            BuildUrl(cloudinary, result.PublicId, 1400),
            result.SecureUrl?.ToString() ?? throw new ImageStorageException("Cloudinary returned no secure image URL."),
            result.Width,
            result.Height);
    }

    public async Task DeleteAsync(string storageKey, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var cloudinary = CreateClient();
        DeletionResult result;
        try
        {
            result = await cloudinary.DestroyAsync(new DeletionParams(storageKey)
            {
                ResourceType = ResourceType.Image,
                Invalidate = true
            });
        }
        catch (Exception exception)
        {
            throw new ImageStorageException("Cloudinary could not delete the image.", exception);
        }

        if (result.Error is not null)
        {
            throw new ImageStorageException("Cloudinary could not delete the image.");
        }

        if (!string.Equals(result.Result, "ok", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(result.Result, "not found", StringComparison.OrdinalIgnoreCase))
        {
            throw new ImageStorageException("Cloudinary did not confirm image deletion.");
        }
    }

    private Cloudinary CreateClient()
    {
        var cloudName = configuration["ImageStorage:Cloudinary:CloudName"];
        var apiKey = configuration["ImageStorage:Cloudinary:ApiKey"];
        var apiSecret = configuration["ImageStorage:Cloudinary:ApiSecret"];
        if (string.IsNullOrWhiteSpace(cloudName) ||
            string.IsNullOrWhiteSpace(apiKey) ||
            string.IsNullOrWhiteSpace(apiSecret))
        {
            throw new ImageStorageException(
                "Cloudinary is not configured. Set ImageStorage:Cloudinary:CloudName, ApiKey, and ApiSecret.");
        }

        return new Cloudinary(new Account(cloudName, apiKey, apiSecret));
    }

    private static string BuildUrl(Cloudinary cloudinary, string publicId, int width) =>
        cloudinary.Api.UrlImgUp
            .Secure(true)
            .Transform(new Transformation()
                .Width(width)
                .Crop("limit")
                .Quality("auto")
                .FetchFormat("auto"))
            .BuildUrl(publicId);
}
