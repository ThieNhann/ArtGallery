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

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await paintingService.DeleteAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }
}
