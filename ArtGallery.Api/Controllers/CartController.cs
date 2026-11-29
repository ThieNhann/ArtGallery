using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using ArtGallery.Api.DTOs;
using ArtGallery.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArtGallery.Api.Controllers;

[ApiController]
[Route("api/cart")]
[Authorize]
public sealed class CartController(ICartService cartService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<CartResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CartResponse>> Get(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await cartService.GetAsync(userId, cancellationToken));
    }

    [HttpPost("items")]
    [ProducesResponseType<CartResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CartResponse>> Add(
        AddCartItemRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await cartService.AddAsync(userId, request.PaintingId, cancellationToken);
        return result.Status switch
        {
            CartOperationStatus.Success => Ok(result.Cart),
            CartOperationStatus.NotFound => NotFound(new ProblemDetails
            {
                Title = "Painting not found",
                Detail = "The requested painting does not exist.",
                Status = StatusCodes.Status404NotFound
            }),
            CartOperationStatus.Unavailable => Conflict(new ProblemDetails
            {
                Title = "Painting unavailable",
                Detail = "The painting is reserved, sold, or hidden and cannot be added.",
                Status = StatusCodes.Status409Conflict
            }),
            _ => Conflict(new ProblemDetails
            {
                Title = "Cart conflict",
                Detail = "The cart changed. Please try again.",
                Status = StatusCodes.Status409Conflict
            })
        };
    }

    [HttpDelete("items/{paintingId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Remove(
        Guid paintingId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var removed = await cartService.RemoveAsync(userId, paintingId, cancellationToken);
        return removed ? NoContent() : NotFound();
    }

    [HttpDelete]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Clear(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        await cartService.ClearAsync(userId, cancellationToken);
        return NoContent();
    }

    private bool TryGetUserId(out string userId)
    {
        userId = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? string.Empty;
        return !string.IsNullOrWhiteSpace(userId);
    }
}
