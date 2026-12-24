using MudBlazor;

namespace Capybara;

/// <summary>
/// Le thème global de l'application, dans l'esprit « code de la route » :
/// bleu marine (signalisation), corail (panneaux stop), ambre (avertissement),
/// fonds clairs et cartes blanches aux coins arrondis.
/// </summary>
public static class UiTheme
{
    // Repères de couleurs (aussi repris dans app.css / index.html).
    public const string Navy = "#122A46";       // barre du haut
    public const string RoadBlue = "#12467E";   // couleur primaire
    public const string Coral = "#E63946";      // accent secondaire

    public static MudTheme Current { get; } = new()
    {
        PaletteLight = new PaletteLight
        {
            Primary = RoadBlue,
            Secondary = Coral,
            Tertiary = "#F4A261",
            Info = "#219EBC",
            Success = "#2A9D8F",
            Warning = "#E9A23B",
            Error = "#D62828",
            Dark = Navy,
            Black = "#1A2333",
            White = "#FFFFFF",
            Background = "#F3F6FB",
            Surface = "#FFFFFF",
            AppbarBackground = Navy,
            AppbarText = "#FFFFFF",
            DrawerBackground = "#FFFFFF",
            DrawerText = "#1A2333",
            DrawerIcon = RoadBlue,
            TextPrimary = "#22314A",
            TextSecondary = "#5B6B85",
            ActionDefault = "#5B6B85",
            LinesDefault = "#D7E0EC",
            LinesInputs = "#B9C8DC",
            TableLines = "#E3EAF4",
            Divider = "#E3EAF4",
        },
        PaletteDark = new PaletteDark
        {
            Primary = "#5B8DEF",
            Secondary = "#FF6B6B",
            Tertiary = "#F4A261",
            Info = "#4CC9E8",
            Success = "#3DBE9C",
            Warning = "#E9C46A",
            Error = "#EF5350",
            Dark = "#0B1220",
            Background = "#0E1726",
            Surface = "#16233A",
            AppbarBackground = "#0B1220",
            AppbarText = "#EAF0F8",
            DrawerBackground = "#111C2F",
            DrawerText = "#EAF0F8",
            DrawerIcon = "#5B8DEF",
            TextPrimary = "#E6ECF5",
            TextSecondary = "#9FB0C8",
            LinesDefault = "#24334D",
            LinesInputs = "#31445F",
            TableLines = "#24334D",
            Divider = "#24334D",
        },
        LayoutProperties = new LayoutProperties
        {
            DefaultBorderRadius = "12px",
        },
    };
}
