using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Services;

public sealed class AdminPaintingService(ArtGalleryDbContext dbContext, IImageStorage imageStorage) : IAdminPaintingService
{
    private const int MaxImagesPerPainting = 8;
    private const long MaxImageSize = 10 * 1024 * 1024;

    public async Task<IReadOnlyList<AdminPaintingResponse>> GetAsync(CancellationToken cancellationToken)
    {
        var paintings = await dbContext.Paintings
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.Images)
            .OrderBy(x => x.Title)
            .ToListAsync(cancellationToken);
        return paintings.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<AdminCategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken)
    {
        return await dbContext.Categories
            .AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new AdminCategoryResponse(x.Id, x.Name, x.Slug))
            .ToListAsync(cancellationToken);
    }

    public async Task<AdminPaintingResponse?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var painting = await dbContext.Paintings
            .AsNoTracking()
            .Include(x => x.Category)
            .Include(x => x.Images)
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        return painting is null ? null : Map(painting);
    }

    public async Task<AdminPaintingResponse> CreateAsync(AdminPaintingRequest request, CancellationToken cancellationToken)
    {
        await ValidateCategoryAsync(request.CategoryId, cancellationToken);
        var painting = Apply(new Painting
        {
            Title = string.Empty,
            Medium = string.Empty
        }, request);
        dbContext.Paintings.Add(painting);
        await dbContext.SaveChangesAsync(cancellationToken);
        return await GetAsync(painting.Id, cancellationToken)
            ?? throw new InvalidOperationException("The painting could not be loaded after creation.");
    }

    public async Task<AdminPaintingResponse?> UpdateAsync(Guid id, AdminPaintingRequest request, CancellationToken cancellationToken)
    {
        await ValidateCategoryAsync(request.CategoryId, cancellationToken);
        var painting = await dbContext.Paintings
            .Include(x => x.Category)
            .Include(x => x.Images)
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (painting is null)
        {
            return null;
        }

        Apply(painting, request);
        await dbContext.SaveChangesAsync(cancellationToken);
        await dbContext.Entry(painting).Reference(x => x.Category).LoadAsync(cancellationToken);
        await dbContext.Entry(painting).Collection(x => x.Images).LoadAsync(cancellationToken);
        return Map(painting);
    }

    public async Task<IReadOnlyList<PaintingImageResponse>?> UploadImagesAsync(
        Guid id,
        IReadOnlyList<IFormFile> files,
        CancellationToken cancellationToken)
    {
        var painting = await dbContext.Paintings
            .Include(x => x.Images)
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (painting is null)
        {
            return null;
        }

        if (files.Count == 0 || files.Count + painting.Images.Count > MaxImagesPerPainting)
        {
            throw new InvalidDataException($"Choose between 1 and {MaxImagesPerPainting - painting.Images.Count} images.");
        }

        foreach (var file in files)
        {
            await ValidateImageAsync(file, cancellationToken);
        }

        var uploaded = new List<StoredPaintingImage>(files.Count);
        try
        {
            foreach (var file in files)
            {
                await using var stream = file.OpenReadStream();
                uploaded.Add(await imageStorage.UploadAsync(id, stream, cancellationToken));
            }

            var firstSortOrder = painting.Images.Count == 0
                ? 0
                : painting.Images.Max(image => image.SortOrder) + 1;
            var images = uploaded.Select((image, index) => new PaintingImage
            {
                PaintingId = id,
                StorageKey = image.StorageKey,
                ThumbUrl = image.ThumbUrl,
                MediumUrl = image.MediumUrl,
                FullUrl = image.FullUrl,
                Width = image.Width,
                Height = image.Height,
                SortOrder = firstSortOrder + index
            }).ToArray();

            dbContext.PaintingImages.AddRange(images);
            await dbContext.SaveChangesAsync(cancellationToken);
            return images.Select(Map).ToArray();
        }
        catch (Exception saveException)
        {
            var cleanupErrors = new List<Exception>();
            foreach (var image in uploaded)
            {
                try
                {
                    await imageStorage.DeleteAsync(image.StorageKey, CancellationToken.None);
                }
                catch (Exception cleanupException)
                {
                    cleanupErrors.Add(cleanupException);
                }
            }

            if (cleanupErrors.Count > 0)
            {
                cleanupErrors.Insert(0, saveException);
                throw new ImageStorageException(
                    "Image upload failed and Cloudinary cleanup also failed.",
                    new AggregateException(cleanupErrors));
            }

            throw;
        }
    }

    public async Task<bool> DeleteImageAsync(Guid paintingId, Guid imageId, CancellationToken cancellationToken)
    {
        var image = await dbContext.PaintingImages
            .SingleOrDefaultAsync(x => x.PaintingId == paintingId && x.Id == imageId, cancellationToken);
        if (image is null)
        {
            return false;
        }

        dbContext.PaintingImages.Remove(image);
        await dbContext.SaveChangesAsync(cancellationToken);
        try
        {
            await DeleteManagedImageAsync(image, CancellationToken.None);
        }
        catch (ImageStorageException exception)
        {
            throw new ImageStorageException(
                "The image record was removed from Neon, but Cloudinary cleanup failed.",
                exception);
        }

        return true;
    }

    public async Task<bool> ReorderImagesAsync(
        Guid paintingId,
        IReadOnlyList<Guid> imageIds,
        CancellationToken cancellationToken)
    {
        var images = await dbContext.PaintingImages
            .Where(x => x.PaintingId == paintingId)
            .ToListAsync(cancellationToken);
        if (images.Count == 0 && !await dbContext.Paintings.AnyAsync(x => x.Id == paintingId, cancellationToken))
        {
            return false;
        }

        if (imageIds.Count != images.Count ||
            imageIds.Distinct().Count() != imageIds.Count ||
            !imageIds.ToHashSet().SetEquals(images.Select(image => image.Id)))
        {
            throw new InvalidDataException("The image order must contain each painting image exactly once.");
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        foreach (var image in images)
        {
            image.SortOrder = -image.SortOrder - 1;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        for (var index = 0; index < imageIds.Count; index++)
        {
            images.Single(image => image.Id == imageIds[index]).SortOrder = index;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var painting = await dbContext.Paintings
            .Include(x => x.Images)
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (painting is null)
        {
            return false;
        }

        var images = painting.Images.ToArray();
        dbContext.Paintings.Remove(painting);
        await dbContext.SaveChangesAsync(cancellationToken);
        await DeleteManagedImagesAsync(images, CancellationToken.None);

        return true;
    }

    private static async Task ValidateImageAsync(IFormFile file, CancellationToken cancellationToken)
    {
        if (file.Length is <= 0 or > MaxImageSize)
        {
            throw new InvalidDataException("Each image must be no larger than 10 MB.");
        }

        var header = new byte[12];
        await using var stream = file.OpenReadStream();
        var bytesRead = 0;
        while (bytesRead < header.Length)
        {
            var read = await stream.ReadAsync(header.AsMemory(bytesRead), cancellationToken);
            if (read == 0)
            {
                break;
            }

            bytesRead += read;
        }

        var isJpeg = bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;
        var isPng = bytesRead >= 8 &&
            header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47 &&
            header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A;
        var isWebp = bytesRead >= 12 &&
            header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46 &&
            header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50;
        if (!isJpeg && !isPng && !isWebp)
        {
            throw new InvalidDataException("Only JPEG, PNG, and WebP images are supported.");
        }
    }

    private async Task DeleteManagedImageAsync(PaintingImage image, CancellationToken cancellationToken)
    {
        var prefix = $"artgallery/paintings/{image.PaintingId:N}/";
        if (image.StorageKey.StartsWith(prefix, StringComparison.Ordinal))
        {
            await imageStorage.DeleteAsync(image.StorageKey, cancellationToken);
        }
    }

    private async Task DeleteManagedImagesAsync(
        IEnumerable<PaintingImage> images,
        CancellationToken cancellationToken)
    {
        var deletionErrors = new List<Exception>();
        foreach (var image in images)
        {
            try
            {
                await DeleteManagedImageAsync(image, cancellationToken);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (ImageStorageException exception)
            {
                deletionErrors.Add(exception);
            }
        }

        if (deletionErrors.Count > 0)
        {
            throw new ImageStorageException(
                "The painting was removed from Neon, but one or more Cloudinary images could not be removed.",
                new AggregateException(deletionErrors));
        }
    }

    private async Task ValidateCategoryAsync(Guid? categoryId, CancellationToken cancellationToken)
    {
        if (categoryId is Guid id &&
            !await dbContext.Categories.AnyAsync(x => x.Id == id, cancellationToken))
        {
            throw new KeyNotFoundException("Category not found.");
        }
    }

    private static Painting Apply(Painting painting, AdminPaintingRequest request)
    {
        painting.Title = request.Title.Trim();
        painting.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        painting.Price = request.Price;
        painting.WidthCm = request.WidthCm;
        painting.HeightCm = request.HeightCm;
        painting.Medium = request.Medium.Trim();
        painting.Year = request.Year;
        painting.IsFramed = request.IsFramed;
        painting.Status = request.Status;
        painting.CategoryId = request.CategoryId;
        return painting;
    }

    private static AdminPaintingResponse Map(Painting painting)
    {
        var image = painting.Images.OrderBy(x => x.SortOrder).FirstOrDefault();
        return new AdminPaintingResponse(
            painting.Id,
            painting.Title,
            painting.Description,
            painting.Price,
            painting.WidthCm,
            painting.HeightCm,
            painting.Medium,
            painting.Year,
            painting.IsFramed,
            painting.Status,
            painting.CategoryId,
            painting.Category?.Name,
            image?.FullUrl,
            painting.Images.OrderBy(x => x.SortOrder).Select(Map).ToArray());
    }

    private static PaintingImageResponse Map(PaintingImage image) =>
        new(image.Id, image.ThumbUrl, image.MediumUrl, image.FullUrl, image.Width, image.Height, image.SortOrder);
}
