namespace Capybara.Configuration;

/// <summary>
/// Strongly-typed view over the URL keys of <c>wwwroot/appsettings.json</c>.
/// Registration fails fast (through <see cref="ConfigurationExtensions.GetRequiredValue"/>)
/// when a key is missing, instead of pages discovering it at navigation time.
/// The DEBUG/Release split for locally-served data files lives here so the
/// pages do not each repeat the same <c>#if</c>.
/// </summary>
public sealed class AppUrls
{
    public required string FileShareServer { get; init; }
    public required string DominoGameServer { get; init; }
    public required string StunServer { get; init; }
    public required string VpicApiRoot { get; init; }
    public required string CountryCodeJsonUrl { get; init; }

    /// <summary>VAPID public key used to subscribe to web push.</summary>
    public required string PushVapidPublicKey { get; init; }

    /// <summary>Root for app data JSON files (races_chien.json, place_flags.json…):
    /// the local dev server in DEBUG, the deployed site otherwise.</summary>
    public required string DataFilesRoot { get; init; }

    /// <summary>Root used to fetch site content (the portfolio README).</summary>
    public required string ContentRoot { get; init; }

    /// <summary>Raw GitHub tree backing the Docs pages (/tutos).</summary>
    public required string DocsRoot { get; init; }

    public static AppUrls FromConfiguration(Microsoft.Extensions.Configuration.IConfiguration configuration)
    {
        return new AppUrls
        {
            FileShareServer = configuration.GetRequiredValue("fileshare.srv"),
            DominoGameServer = configuration.GetRequiredValue("dominogame.srv"),
            StunServer = configuration.GetRequiredValue("StunServer"),
            VpicApiRoot = configuration.GetRequiredValue("vpicApiRootPath"),
            CountryCodeJsonUrl = configuration.GetRequiredValue("countryCode"),
            PushVapidPublicKey = configuration.GetRequiredValue("push.vapid.publicKey"),
#if DEBUG
            DataFilesRoot = configuration.GetRequiredValue("rootPath"),
#else
            DataFilesRoot = configuration.GetRequiredValue("githubLink"),
#endif
            ContentRoot = configuration.GetRequiredValue("raw.githubusercontent"),
            DocsRoot = configuration.GetRequiredValue("raw.githubusercontent.master"),
        };
    }
}
