namespace Capybara.Startup;

/// <summary>
/// Application-service registrations: PWA updater, hash checking, the VPIC
/// maker service and speech synthesis.
/// </summary>
public static class AppStartup
{
    public static void AddAppStartup(this WebAssemblyHostBuilder builder)
    {
        builder.Services.AddPWAUpdater();

        builder.Services.AddSingleton<HashServiceFactory>();
        builder.Services.AddTransient<IMakerService, MakerService>();

        builder.Services.AddSpeechSynthesis();
    }
}
