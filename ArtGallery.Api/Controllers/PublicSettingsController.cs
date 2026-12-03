using ArtGallery.Api.Data;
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
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var settings = await dbContext.SiteSettings
            .AsNoTracking()
            .SingleOrDefaultAsync(x => x.Id == 1, cancellationToken);
        if (settings is null)
        {
            return NotFound();
        }

        return Ok(new
        {
            settings.FlatShippingFee,
            settings.ReservationMinutes
        });
    }
}
