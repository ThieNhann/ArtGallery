using ArtGallery.Api.Data;
using ArtGallery.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ArtGallery.Api.Controllers;

[ApiController]
[Route("api/public/settings")]
[AllowAnonymous]
public sealed class PublicSettingsController(ArtGalleryDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PublicSiteSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicSiteSettingsResponse>> Get(CancellationToken cancellationToken)
    {
        var settings = await dbContext.SiteSettings
            .AsNoTracking()
            .SingleOrDefaultAsync(x => x.Id == 1, cancellationToken);
        if (settings is null)
        {
            return NotFound();
        }

        return Ok(new PublicSiteSettingsResponse(
            settings.ShopName,
            settings.ArtistName,
            settings.ArtistBio,
            settings.ArtistPhotoUrl,
            settings.LogoUrl,
            settings.PrimaryColor,
            settings.ContactEmail,
            settings.ReturnPolicy,
            settings.FlatShippingFee,
            settings.ReservationMinutes));
    }
}
