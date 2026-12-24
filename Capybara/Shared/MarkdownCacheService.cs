using System.Collections.Concurrent;

namespace Capybara.Shared;

/// <summary>
/// Met en cache le HTML rendu des documents Markdown distants (README du
/// portfolio, pages de documentation). Les fichiers source sont des ressources
/// versionnées : les re-télécharger et les re-analyser (Markdig) à chaque
/// navigation est du gaspillage. Le cache vit toute la session de l'onglet.
/// </summary>
public sealed class MarkdownCacheService
{
    private readonly ConcurrentDictionary<string, string> _cache = new(StringComparer.Ordinal);
    private readonly HttpClient _httpClient;

    public MarkdownCacheService(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    /// <summary>
    /// Renvoie le HTML rendu pour l'URL donnée, en ne téléchargeant et
    /// n'analysant le Markdown qu'à la première occurrence.
    /// </summary>
    public async Task<string> GetHtmlAsync(string url)
    {
        if (_cache.TryGetValue(url, out var cached))
        {
            return cached;
        }

        var markdown = await _httpClient.GetStringAsync(url);
        var html = MarkdownRenderer.ToHtml(markdown);
        _cache[url] = html;
        return html;
    }
}
