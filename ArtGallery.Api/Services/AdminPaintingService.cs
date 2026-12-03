using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Services;

public sealed class AdminPaintingService(ArtGalleryDbContext dbContext) : IAdminPaintingService
{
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

        if (!string.IsNullOrWhiteSpace(request.ImageUrl))
        {
            painting.Images.Add(new PaintingImage
            {
                Painting = painting,
                StorageKey = painting.Id.ToString(),
                ThumbUrl = request.ImageUrl.Trim(),
                MediumUrl = request.ImageUrl.Trim(),
                FullUrl = request.ImageUrl.Trim(),
                Width = 1,
                Height = 1,
                SortOrder = 0
            });
        }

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
        var image = painting.Images.OrderBy(x => x.SortOrder).FirstOrDefault();
        if (string.IsNullOrWhiteSpace(request.ImageUrl))
        {
            if (image is not null)
            {
                dbContext.PaintingImages.Remove(image);
            }
        }
        else if (image is null)
        {
            painting.Images.Add(new PaintingImage
            {
                Painting = painting,
                StorageKey = painting.Id.ToString(),
                ThumbUrl = request.ImageUrl.Trim(),
                MediumUrl = request.ImageUrl.Trim(),
                FullUrl = request.ImageUrl.Trim(),
                Width = 1,
                Height = 1,
                SortOrder = 0
            });
        }
        else
        {
            image.ThumbUrl = request.ImageUrl.Trim();
            image.MediumUrl = request.ImageUrl.Trim();
            image.FullUrl = request.ImageUrl.Trim();
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await dbContext.Entry(painting).Reference(x => x.Category).LoadAsync(cancellationToken);
        await dbContext.Entry(painting).Collection(x => x.Images).LoadAsync(cancellationToken);
        return Map(painting);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var painting = await dbContext.Paintings
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (painting is null)
        {
            return false;
        }

        dbContext.Paintings.Remove(painting);
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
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
            image?.FullUrl);
    }
}
