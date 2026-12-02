using Microsoft.Extensions.DependencyInjection;

namespace ArtGallery.Api.Services;

public sealed class OrderReservationCleanupService(
    IServiceScopeFactory scopeFactory,  // Factory tạo scope mới nhằm lấy cái dịch vụ dạng Scoped
    ILogger<OrderReservationCleanupService> logger) : BackgroundService         // Log hệ thống
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)    
     // Method được ASPNET gọi khi app chạy, stoppingToken phát tín hiệu dừng khi app tắt
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));   
        // Timer hiện đại, async, chạy 1 lần mỗi phút, không block luồng
        do
        {
            await using var scope = scopeFactory.CreateAsyncScope();    // Tạo 1 scope độc lập cho lần quét, await using sẽ tự động giải phóng tài nguyên
            var orderService = scope.ServiceProvider.GetRequiredService<IOrderService>();   // Lấy service IOrderService từ DI, đã đăng ký trong Program.cs
            var expiredCount = await orderService.ExpirePendingBankTransfersAsync(stoppingToken);  // Hàm nghiệp vụ tìm đơn chờ chuyển khoảng nhưng đã hết hạn, cập nhật trạng thái sang hết hạn/hủy, nhả lại giữ chỗ, trả về số đơn đã xử lý
            if (expiredCount > 0)   // Khi log nếu có đơn bị hết hạn
            {
                logger.LogInformation(
                    "Expired {OrderCount} pending bank-transfer reservations.",
                    expiredCount);
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken)); // Tạm nghỉ bất đồng bộ hết 1 phút thì lặp, hoặc thoát vòng lặp và dừng service nếu app tắt.
    }
}
