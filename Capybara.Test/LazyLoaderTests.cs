using Capybara.Services;

namespace Capybara.Test;

/// <summary>
/// Pins the route → lazy-assembly mapping in <see cref="LazyLoader"/>.
/// A wrong entry here silently produces TypeLoadException / missing-route
/// errors at first navigation, which is exactly what happened once with
/// the case-sensitive match on /guessbreed.
/// </summary>
[TestFixture]
public class LazyLoaderTests
{
    private const string SignalR = "Microsoft.AspNetCore.SignalR.Client.dll";
    private const string Zxing = "ZXingBlazor.dll";
    private const string Scanner = "ReactorBlazorQRCodeScanner.dll";
    private const string Charts = "Blazor-ApexCharts.dll";
    private const string Calendar = "Heron.MudCalendar.dll";
    private const string Speech = "Toolbelt.Blazor.SpeechSynthesis.dll";

    private static void AssertAssemblies(string path, params string[] expected)
        => Assert.That(LazyLoader.AssembliesFor(path), Is.EquivalentTo(expected));

    [Test]
    public void FileTransferSender_Loads_SignalR_And_Both_QR_Assemblies()
        => AssertAssemblies("file-transfer/sender", SignalR, Zxing, Scanner);

    [Test]
    public void FileTransferReceiver_Loads_SignalR_And_QR_Assemblies()
        => AssertAssemblies("file-transfer/receiver/123", SignalR, Zxing, Scanner);

    [Test]
    public void CodeScan_Loads_SignalR_And_QR_Assemblies()
        => AssertAssemblies("CodeScan", SignalR, Zxing, Scanner);

    [Test]
    public void Domino_Routes_Load_SignalR()
    {
        AssertAssemblies("dominomain", SignalR);
        AssertAssemblies("domino/create", SignalR);
        AssertAssemblies("domino/game/host/2/3", SignalR);
    }

    [Test]
    public void Chart_Pages_Load_ApexCharts_Whatever_The_Casing()
    {
        // The historical bug: nav links use lowercase, route templates mixed case.
        AssertAssemblies("chart", Charts);
        AssertAssemblies("GuessBreed", Charts);
        AssertAssemblies("guessbreed", Charts);
        AssertAssemblies("CountriesQuiz", Charts);
    }

    [Test]
    public void Calendar_Routes_Load_Heron_MudCalendar()
    {
        AssertAssemblies("calendar", Calendar);
        AssertAssemblies("makeappointment", Calendar);
    }

    [Test]
    public void SpeechSynthesis_Route_Loads_Speech_Assembly()
        => AssertAssemblies("SpeechSynthesis", Speech);

    [Test]
    public void Leading_And_Trailing_Slashes_Are_Ignored()
    {
        AssertAssemblies("/chart/", Charts);
        AssertAssemblies("/dominomain", SignalR);
    }

    [Test]
    public void Unrelated_Routes_Load_Nothing()
    {
        AssertAssemblies("", []);
        AssertAssemblies("aboutme", []);
        AssertAssemblies("interops", []);
        AssertAssemblies("motomakers", []);
    }
}
