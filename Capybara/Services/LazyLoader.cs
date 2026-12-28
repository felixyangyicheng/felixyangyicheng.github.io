using System.Reflection;
using Microsoft.AspNetCore.Components.WebAssembly.Services;
using Microsoft.Extensions.Logging;

namespace Capybara.Services;

/// <summary>
/// Télécharge à la demande les assemblys déclarés en
/// <c>BlazorWebAssemblyLazyLoad</c> dans le .csproj, pour l'URL courante avant
/// le premier rendu (PreloadAsync) puis pour chaque navigation
/// (OnNavigateAsync, branché sur le Router de App.razor).
/// Évite de télécharger d'entrée de jeu les ~ assemblies utilisés par seules
/// quelques routes (graphiques, QR, SignalR, calendrier, synthèse vocale).
/// </summary>
public class LazyLoader
{
    public List<Assembly> AdditionalAssemblies { get; } = new();

    private readonly LazyAssemblyLoader _lazyAssemblyLoader;
    private readonly NavigationManager _navigationManager;
    private readonly ILogger<LazyLoader> _logger;

    public LazyLoader(
        LazyAssemblyLoader lazyAssemblyLoader,
        NavigationManager navigationManager,
        ILogger<LazyLoader> logger)
    {
        _lazyAssemblyLoader = lazyAssemblyLoader;
        _navigationManager = navigationManager;
        _logger = logger;
    }

    public Task OnNavigateAsync(Microsoft.AspNetCore.Components.Routing.NavigationContext context) =>
        OnNavigateAsync(context.Path.Trim('/'));

    /// <summary>
    /// Précharge les assemblys de l'URL courante. À appeler avant
    /// <c>RunAsync()</c> : les pages pré-rendues (BlazorWasmPreRendering.Build)
    /// scintilleraient sans les types déjà en mémoire.
    /// </summary>
    public async Task PreloadAsync()
    {
        var uri = new Uri(_navigationManager.Uri);
        await OnNavigateAsync(uri.LocalPath.Trim('/'));
    }

    private async Task OnNavigateAsync(string path)
    {
        try
        {
            var assemblies = AssembliesFor(path);
            if (assemblies.Length == 0)
            {
                return;
            }

            var loaded = await _lazyAssemblyLoader.LoadAssembliesAsync(assemblies);
            foreach (var assembly in loaded)
            {
                if (!AdditionalAssemblies.Contains(assembly))
                {
                    AdditionalAssemblies.Add(assembly);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erreur de chargement des assemblys différés pour « {Path} »", path);
        }
    }

    // internal + static so the unit tests can pin the route→assembly mapping
    // without spinning up the LazyAssemblyLoader (this table caused a real
    // TypeLoadException bug once, see the case-normalization note below).
    internal static string[] AssembliesFor(string path)
    {
        path = path.Trim('/');
        // Empty for now (2026-12-28): every package assembly ships eager. The
        // Router's startup route-table scan reflects over Capybara's public
        // types, which derive from Heron.MudCalendar/MudBlazor bases — deferring
        // any referenced assembly makes that scan throw and the app never boots
        // on ANY route (see the note in Capybara.csproj). This stays as the
        // tested hook for when lazy pages move into their own class library.
        return [];
    }
}
