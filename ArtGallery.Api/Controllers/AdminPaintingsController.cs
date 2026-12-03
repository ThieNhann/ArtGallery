using ArtGallery.Api.DTOs;
using ArtGallery.Api.Identity;
using ArtGallery.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArtGallery.Api.Controllers;

[ApiController]
[Route("api/admin/paintings")]
[Authorize(Roles = ApplicationRoles.Admin)]
public sealed class AdminPaintingsController(IAdminPaintingService paintingService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminPaintingResponse>>> Get(CancellationToken cancellationToken) =>
        Ok(await paintingService.GetAsync(cancellationToken));

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<AdminCategoryResponse>>> GetCategories(CancellationToken cancellationToken) =>
        Ok(await paintingService.GetCategoriesAsync(cancellationToken));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminPaintingResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var painting = await paintingService.GetAsync(id, cancellationToken);
        return painting is null ? NotFound() : Ok(painting);
    }

    [HttpPost]
    public async Task<ActionResult<AdminPaintingResponse>> Create(
        AdminPaintingRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var painting = await paintingService.CreateAsync(request, cancellationToken);
            return CreatedAtAction(nameof(Get), new { id = painting.Id }, painting);
        }
        catch (KeyNotFoundException exception)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid category",
                Detail = exception.Message,
                Status = StatusCodes.Status400BadRequest
            });
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AdminPaintingResponse>> Update(
        Guid id,
        AdminPaintingRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var painting = await paintingService.UpdateAsync(id, request, cancellationToken);
            return painting is null ? NotFound() : Ok(painting);
        }
        catch (KeyNotFoundException exception)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid category",
                Detail = exception.Message,
                Status = StatusCodes.Status400BadRequest
            });
        }
    }

    [HttpPost("{id:guid}/images")]
    [RequestSizeLimit(82_000_000)]
    [ProducesResponseType<IReadOnlyList<PaintingImageResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<PaintingImageResponse>>> UploadImages(
        Guid id,
        [FromForm] List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        try
        {
            var images = await paintingService.UploadImagesAsync(id, files, cancellationToken);
            return images is null ? NotFound() : Ok(images);
        }
        catch (InvalidDataException exception)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid image upload",
                Detail = exception.Message,
                Status = StatusCodes.Status400BadRequest
            });
        }
        catch (ImageStorageException exception)
        {
            return ImageStorageProblem(exception);
        }
    }

    [HttpDelete("{id:guid}/images/{imageId:guid}")]
    public async Task<IActionResult> DeleteImage(Guid id, Guid imageId, CancellationToken cancellationToken)
    {
        try
        {
            var deleted = await paintingService.DeleteImageAsync(id, imageId, cancellationToken);
            return deleted ? NoContent() : NotFound();
        }
        catch (ImageStorageException exception)
        {
            return ImageStorageProblem(exception);
        }
    }

    [HttpPut("{id:guid}/images/order")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ReorderImages(
        Guid id,
        PaintingImageOrderRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            if (request.ImageIds is null)
            {
                throw new InvalidDataException("Provide the ordered list of image IDs.");
            }

            var reordered = await paintingService.ReorderImagesAsync(id, request.ImageIds, cancellationToken);
            return reordered ? NoContent() : NotFound();
        }
        catch (InvalidDataException exception)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid image order",
                Detail = exception.Message,
                Status = StatusCodes.Status400BadRequest
            });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        try
        {
            var deleted = await paintingService.DeleteAsync(id, cancellationToken);
            return deleted ? NoContent() : NotFound();
        }
        catch (ImageStorageException exception)
        {
            return ImageStorageProblem(exception);
        }
    }

    private ObjectResult ImageStorageProblem(ImageStorageException exception) =>
        StatusCode(StatusCodes.Status502BadGateway, new ProblemDetails
        {
            Title = "Image storage operation failed",
            Detail = exception.Message,
            Status = StatusCodes.Status502BadGateway
        });
}
