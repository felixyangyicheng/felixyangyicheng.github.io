using Microsoft.Extensions.DependencyInjection;

namespace Capybara.Startup;

/// <summary>
/// HTTP/networking registrations: the same-origin client and the named
/// push-notification API client.
/// </summary>
public static class HttpStartup
{
    public static void AddHttpStartup(this WebAssemblyHostBuilder builder) =>
        builder.Services.AddHttpServices(builder.HostEnvironment, builder.Configuration);

    /// <summary>
    /// IServiceCollection overload. Also used by the pre-rendering server:
    /// BlazorWasmPreRendering.Build calls the static ConfigureServices() in
    /// Program.cs when it pre-renders the app at publish time.
    /// </summary>
    public static void AddHttpServices(this IServiceCollection services, IWebAssemblyHostEnvironment hostEnvironment, IConfiguration configuration)
    {
        // Same-origin HttpClient (BaseAddress points at the deployed site itself).
        services.AddScoped(sp => new HttpClient { BaseAddress = new Uri(hostEnvironment.BaseAddress) });

        // Push-notification API client. The config key differs between environments;
        // consumers resolve this named client instead of rebuilding URLs themselves.
#if DEBUG
        const string notificationApiConfigKey = "notification.push.srv.local";
#else
        const string notificationApiConfigKey = "notification.push.srv";
#endif
        services.AddHttpClient("notification.push.srv", client =>
        {
            client.BaseAddress = new Uri(configuration.GetRequiredValue(notificationApiConfigKey));
        });
    }
}
