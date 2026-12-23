namespace Capybara.Startup;

/// <summary>
/// HTTP/networking registrations: the same-origin client and the named
/// push-notification API client.
/// </summary>
public static class HttpStartup
{
    public static void AddHttpStartup(this WebAssemblyHostBuilder builder)
    {
        // Same-origin HttpClient (BaseAddress points at the deployed site itself).
        builder.Services.AddScoped(sp => new HttpClient { BaseAddress = new Uri(builder.HostEnvironment.BaseAddress) });

        // Push-notification API client. The config key differs between environments;
        // consumers resolve this named client instead of rebuilding URLs themselves.
#if DEBUG
        const string notificationApiConfigKey = "notification.push.srv.local";
#else
        const string notificationApiConfigKey = "notification.push.srv";
#endif
        builder.Services.AddHttpClient("notification.push.srv", client =>
        {
            client.BaseAddress = new Uri(builder.Configuration.GetRequiredValue(notificationApiConfigKey));
        });
    }
}
