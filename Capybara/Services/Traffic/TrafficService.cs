using Capybara.Models.Traffic;

namespace Capybara.Services.Traffic;

public enum TrafficLevel
{
    Unknown = 0,
    FreeFlow,
    Heavy,
    Congested,
    Impossible,
}

/// <summary>One road (aggregated over its segments) for the summary table and 3D map.</summary>
public sealed record TrafficRoad(
    string Name,
    TrafficLevel Level,
    double AverageSpeed,
    int MaxSpeed,
    int SegmentCount,
    double[][]? Line)
{
    public string LevelLabel => Level switch
    {
        TrafficLevel.FreeFlow => "Fluide",
        TrafficLevel.Heavy => "Chargé",
        TrafficLevel.Congested => "Congestionné",
        TrafficLevel.Impossible => "Circulation impossible",
        _ => "Inconnu",
    };

    public static string ColorFor(TrafficLevel level) => level switch
    {
        TrafficLevel.FreeFlow => "#2A9D8F",
        TrafficLevel.Heavy => "#E9A23B",
        TrafficLevel.Congested => "#E63946",
        TrafficLevel.Impossible => "#8E0E1C",
        _ => "#5B6B85",
    };

    public string Color => ColorFor(Level);
}

public sealed record TrafficSnapshot(
    DateTimeOffset? ObservedAt,
    int TotalSegments,
    IReadOnlyDictionary<TrafficLevel, int> StatusCounts,
    IReadOnlyList<TrafficRoad> Roads);

/// <summary>
/// Rennes Métropole "Etat du trafic en temps réel" open dataset
/// (Opendatasoft API v2.1, refreshed every 5 minutes). The dataset holds only
/// the latest snapshot of every road segment (~2.8k rows), so we page through
/// it (ODS v2 caps limit at 1000) and aggregate per road for the UI/3D view.
/// </summary>
public sealed class TrafficService
{
    private const string ApiBase =
        "https://data.rennesmetropole.fr/api/explore/v2.1/catalog/datasets/etat-du-trafic-en-temps-reel/records";
    // This Opendatasoft deployment caps `limit` at 100 (-1 <= limit <= 100);
    // `select` keeps the payload small (drop fields the UI never reads).
    private const int PageSize = 100;
    private const string Query =
        "?select=datetime,predefinedlocationreference,denomination,averagevehiclespeed,trafficstatus,traveltimereliability,vitesse_maxi,geo_shape";

    private readonly HttpClient _http;
    private readonly ILogger<TrafficService> _logger;

    // Small time cache: the /trafic page (chips+table) and its TrafficStage
    // component (or the home-page teaser) fetch together; one paged download
    // per window instead of two. The dataset itself refreshes every 5 minutes.
    private static readonly TimeSpan CacheWindow = TimeSpan.FromMinutes(2);
    private TrafficSnapshot? _cached;
    private DateTimeOffset _cachedAt = DateTimeOffset.MinValue;

    public TrafficService(HttpClient http, ILogger<TrafficService> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<TrafficSnapshot> GetSnapshotAsync(CancellationToken ct = default)
    {
        if (_cached is not null && DateTimeOffset.UtcNow - _cachedAt < CacheWindow)
        {
            return _cached;
        }

        var all = new List<TrafficSegment>();
        int? total = null;
        var localObserved = DateTimeOffset.MinValue;
        var statuses = new Dictionary<TrafficLevel, int>();
        var seenSegmentIds = new HashSet<string>();
        for (var page = 0; page < 30; page++)
        {
            var url = $"{ApiBase}{Query}&limit={PageSize}&offset={page * PageSize}";
            var response = await _http.GetFromJsonAsync<TrafficResponse>(url, ct);
            if (response is null || response.Results.Count == 0)
            {
                break;
            }

            foreach (var s in response.Results)
            {
                // Offset pagination can overlap while the feed updates mid-scan:
                // dedupe on the segment reference + timestamp.
                var key = $"{s.PredefinedLocationReference}|{s.Datetime}";
                if (seenSegmentIds.Add(key))
                {
                    all.Add(s);
                }

                var level = ParseLevel(s.TrafficStatus);
                statuses[level] = statuses.GetValueOrDefault(level) + 1;
                if (DateTimeOffset.TryParse(s.Datetime, out var dt) && dt > localObserved)
                {
                    localObserved = dt;
                }
            }

            total = response.TotalCount;
            if (all.Count >= (total ?? 0))
            {
                break;
            }
        }

        // Aggregate() recounts statuses from the deduped list; the incremental
        // counters above are only used to pick the freshness stamp.
        _ = statuses;
        var snapshot = Aggregate(all, total ?? all.Count) with { };
        // Recompute the observed stamp from the deduped set (Aggregate already
        // did, but from parsed datetimes; localObserved is equivalent and exact).
        if (localObserved != DateTimeOffset.MinValue)
        {
            snapshot = snapshot with { ObservedAt = localObserved };
        }
        _cached = snapshot;
        _cachedAt = DateTimeOffset.UtcNow;
        return snapshot;
    }

    internal static TrafficSnapshot Aggregate(IReadOnlyList<TrafficSegment> segments, int totalCount)
    {
        var statuses = new Dictionary<TrafficLevel, int>();
        DateTimeOffset? observed = null;

        foreach (var s in segments)
        {
            var level = ParseLevel(s.TrafficStatus);
            statuses[level] = statuses.GetValueOrDefault(level) + 1;
            if (DateTimeOffset.TryParse(s.Datetime, out var dt)
                && (observed is null || dt > observed))
            {
                observed = dt;
            }
        }

        var roads = segments
            .GroupBy(s => string.IsNullOrWhiteSpace(s.Denomination) ? "Tronçon inconnu" : s.Denomination.Trim())
            .Select(g =>
            {
                var worst = TrafficLevel.Unknown;
                foreach (var s in g)
                {
                    var level = ParseLevel(s.TrafficStatus);
                    if (level > worst)
                    {
                        worst = level;
                    }
                }

                var line = g.FirstOrDefault(s => s.GeoShape?.Geometry?.Coordinates is { Count: >= 2 })
                    ?.GeoShape?.Geometry?.Coordinates;

                return new TrafficRoad(
                    g.Key,
                    worst,
                    g.Where(s => s.AverageVehicleSpeed > 0).Select(s => (double)s.AverageVehicleSpeed).DefaultIfEmpty(0).Average(),
                    g.Max(s => s.MaxSpeed),
                    g.Count(),
                    line is null ? null : line.Select(p => new double[] { p[0], p[1] }).ToArray());
            })
            .OrderByDescending(r => (int)r.Level)
            .ThenByDescending(r => r.SegmentCount)
            .ToList();

        return new TrafficSnapshot(observed, totalCount, statuses, roads);
    }

    public static TrafficLevel ParseLevel(string? status) => status switch
    {
        "freeFlow" => TrafficLevel.FreeFlow,
        "heavy" => TrafficLevel.Heavy,
        "congested" => TrafficLevel.Congested,
        "impossible" => TrafficLevel.Impossible,
        _ => TrafficLevel.Unknown,
    };
}
