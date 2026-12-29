namespace Capybara.Models.Traffic;

/// <summary>
/// One road segment of the Rennes Métropole real-time traffic open dataset
/// (etat-du-trafic-en-temps-reel, ODS API v2.1). Only the fields the 3D view
/// consumes; JSON is snake_case, mapped via attributes.
/// </summary>
public sealed class TrafficSegment
{
    [System.Text.Json.Serialization.JsonPropertyName("datetime")]
    public string Datetime { get; set; } = "";

    [System.Text.Json.Serialization.JsonPropertyName("predefinedlocationreference")]
    public string? PredefinedLocationReference { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("denomination")]
    public string Denomination { get; set; } = "";

    [System.Text.Json.Serialization.JsonPropertyName("averagevehiclespeed")]
    public int AverageVehicleSpeed { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("trafficstatus")]
    public string TrafficStatus { get; set; } = "unknown";

    [System.Text.Json.Serialization.JsonPropertyName("traveltimereliability")]
    public int TravelTimeReliability { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("vitesse_maxi")]
    public int MaxSpeed { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("geo_shape")]
    public GeoShape? GeoShape { get; set; }
}

public sealed class GeoShape
{
    [System.Text.Json.Serialization.JsonPropertyName("type")]
    public string Type { get; set; } = "";

    [System.Text.Json.Serialization.JsonPropertyName("geometry")]
    public GeoGeometry? Geometry { get; set; }
}

public sealed class GeoGeometry
{
    [System.Text.Json.Serialization.JsonPropertyName("type")]
    public string Type { get; set; } = "";

    /// <summary>LineString coordinates as [ [lon, lat], … ].</summary>
    [System.Text.Json.Serialization.JsonPropertyName("coordinates")]
    public List<List<double>>? Coordinates { get; set; }
}

/// <summary>ODS v2.1 records envelope (only what we need).</summary>
public sealed class TrafficResponse
{
    [System.Text.Json.Serialization.JsonPropertyName("total_count")]
    public int TotalCount { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("results")]
    public List<TrafficSegment> Results { get; set; } = [];
}

/// <summary>JSONP callback envelope returned by the ODS _context=jsonp variant.</summary>
public sealed class TrafficJsonp
{
    [System.Text.Json.Serialization.JsonPropertyName("dataset")]
    public string? Dataset { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("records")]
    public TrafficResponse? Records { get; set; }
}
