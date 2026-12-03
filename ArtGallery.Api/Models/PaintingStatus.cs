using System.Text.Json.Serialization;

namespace ArtGallery.Api.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum PaintingStatus
{
    Available,
    Reserved,
    Sold,
    Hidden
}
