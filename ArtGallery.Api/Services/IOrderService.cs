using ArtGallery.Api.DTOs;
using ArtGallery.Api.Models;

namespace ArtGallery.Api.Services;

public interface IOrderService
{
    Task<CreateOrderResult> CreateFromCartAsync(
        string userId,
        CreateOrderRequest request,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<OrderResponse>> GetMineAsync(
        string userId,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<OrderResponse>> GetAllAsync(CancellationToken cancellationToken);

    Task<OrderResponse?> GetMineAsync(
        string userId,
        Guid orderId,
        CancellationToken cancellationToken);

    Task<OrderOperationResult> ConfirmBankTransferAsync(
        Guid orderId,
        CancellationToken cancellationToken);

    Task<OrderOperationResult> UpdateStatusAsync(
        Guid orderId,
        OrderStatus status,
        CancellationToken cancellationToken);

    Task<int> ExpirePendingBankTransfersAsync(CancellationToken cancellationToken);
}
