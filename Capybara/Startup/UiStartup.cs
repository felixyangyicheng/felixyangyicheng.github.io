namespace Capybara.Startup;

/// <summary>
/// UI component-library registrations: ApexCharts, BootstrapBlazor and MudBlazor.
/// </summary>
public static class UiStartup
{
    public static void AddUiStartup(this WebAssemblyHostBuilder builder)
    {
        builder.Services.AddApexCharts(e =>
        {
            e.GlobalOptions = new ApexChartBaseOptions
            {
#if DEBUG
                Debug = true,
#endif
                Theme = new Theme { Palette = PaletteType.Palette6 }
            };
        });

        builder.Services.AddBootstrapBlazor();

        builder.Services.AddMudServices(config =>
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
