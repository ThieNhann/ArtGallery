using ArtGallery.Api.DTOs;
using ArtGallery.Api.Identity;
using ArtGallery.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArtGallery.Api.Controllers;

[ApiController]
[Route("api/admin/settings")]
[Authorize(Roles = ApplicationRoles.Admin)]
public sealed class AdminSiteSettingsController(IAdminSiteSettingsService settingsService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<AdminSiteSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminSiteSettingsResponse>> Get(CancellationToken cancellationToken)
    {
        var settings = await settingsService.GetAsync(cancellationToken);
        return settings is null ? NotFound() : Ok(settings);
    }

    [HttpPut]
    [ProducesResponseType<AdminSiteSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminSiteSettingsResponse>> Update(
        AdminSiteSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var settings = await settingsService.UpdateAsync(request, cancellationToken);
        return settings is null ? NotFound() : Ok(settings);
    }
}
