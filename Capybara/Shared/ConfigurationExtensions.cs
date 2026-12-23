using Microsoft.Extensions.Configuration;

namespace Capybara.Shared;

/// <summary>
/// Helpers for reading configuration values that the application cannot run without.
/// </summary>
public static class ConfigurationExtensions
{
    /// <summary>
    /// Gets a configuration value, throwing a descriptive exception when it is missing
    /// instead of failing later with an opaque <c>NullReferenceException</c>.
    /// </summary>
    /// <param name="configuration">The configuration source.</param>
    /// <param name="key">The configuration key to read.</param>
    /// <returns>The configured value.</returns>
    /// <exception cref="InvalidOperationException">Thrown when the key is not configured.</exception>
    public static string GetRequiredValue(this IConfiguration configuration, string key)
    {
        return configuration.GetValue<string>(key)
            ?? throw new InvalidOperationException(
                $"Missing configuration value '{key}'. Check wwwroot/appsettings.json.");
    }
}