using System.Text.Json.Serialization;

namespace ArtGallery.Api.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum PaymentMethod
{
    BankTransfer,
    CashOnDelivery
}
