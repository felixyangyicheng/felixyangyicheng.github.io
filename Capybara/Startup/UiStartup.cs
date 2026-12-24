using Microsoft.Extensions.DependencyInjection;

namespace Capybara.Startup;

/// <summary>
/// UI component-library registrations: ApexCharts and MudBlazor.
/// </summary>
public static class UiStartup
{
    public static void AddUiStartup(this WebAssemblyHostBuilder builder) =>
        builder.Services.AddUiServices();

    /// <summary>
    /// IServiceCollection overload. Also used by the pre-rendering server
    /// (see BlazorWasmPreRendering.Build and the static ConfigureServices()
    /// in Program.cs).
    /// </summary>
    public static void AddUiServices(this IServiceCollection services)
    {
        services.AddApexCharts(e =>
        {
            e.GlobalOptions = new ApexChartBaseOptions
            {
#if DEBUG
                Debug = true,
#else
                Debug = false,
#endif
                Theme = new Theme { Palette = PaletteType.Palette6 }
            };
        });

        services.AddMudServices(config =>
        {
            config.SnackbarConfiguration.PositionClass = Defaults.Classes.Position.BottomLeft;
            config.SnackbarConfiguration.PreventDuplicates = false;
            config.SnackbarConfiguration.NewestOnTop = false;
            config.SnackbarConfiguration.ShowCloseIcon = true;
            config.SnackbarConfiguration.VisibleStateDuration = 2000;
            config.SnackbarConfiguration.HideTransitionDuration = 500;
            config.SnackbarConfiguration.ShowTransitionDuration = 500;
            config.SnackbarConfiguration.SnackbarVariant = Variant.Filled;
        });
    }
}
