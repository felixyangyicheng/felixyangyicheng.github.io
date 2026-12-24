using Microsoft.Extensions.DependencyInjection;

namespace Capybara.Startup;

/// <summary>
/// Application-service registrations: PWA updater, hash checking, the VPIC
/// maker service, markdown caching, lazy assembly loading and speech synthesis.
/// </summary>
public static class AppStartup
{
    public static void AddAppStartup(this WebAssemblyHostBuilder builder) =>
        builder.Services.AddAppServices();

    /// <summary>
    /// IServiceCollection overload. Also used by the pre-rendering server
    /// (see BlazorWasmPreRendering.Build and the static ConfigureServices()
    /// in Program.cs).
    /// </summary>
    public static void AddAppServices(this IServiceCollection services)
    {
        services.AddPWAUpdater();

        services.AddSingleton<HashServiceFactory>();
        services.AddSingleton<MarkdownCacheService>();
        services.AddSingleton<LazyLoader>();

        services.AddTransient<IMakerService, MakerService>();

        services.AddSpeechSynthesis();
    }
}
