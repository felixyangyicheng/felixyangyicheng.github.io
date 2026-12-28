using Capybara.Services;

namespace Capybara.Test;

/// <summary>
/// Pins the route → lazy-assembly mapping in <see cref="LazyLoader"/>.
/// Since 2026-12-28 the map is deliberately EMPTY (all assemblies ship eager):
/// the Router's startup route-table scan reflects over Capybara's public types,
/// which derive from package bases (Heron.MudCalendar, MudBlazor), so deferring
/// any referenced assembly crashed the boot of EVERY route with a
/// ReflectionTypeLoadException (AOT surfaced it as a wasm "null function" trap).
/// These tests keep that decision explicit and guard the hook's path handling.
/// </summary>
[TestFixture]
public class LazyLoaderTests
{
    private static void AssertNoLazyAssemblies(string path)
        => Assert.That(LazyLoader.AssembliesFor(path), Is.Empty);

    [Test]
    public void NoRouteCurrentlyRequires_LazyAssemblies()
    {
        AssertNoLazyAssemblies("");
        AssertNoLazyAssemblies("file-transfer/sender");
        AssertNoLazyAssemblies("CodeScan");
        AssertNoLazyAssemblies("dominomain");
        AssertNoLazyAssemblies("domino/game/h/2/3");
        AssertNoLazyAssemblies("chart");
        AssertNoLazyAssemblies("guessbreed");
        AssertNoLazyAssemblies("calendar");
        AssertNoLazyAssemblies("makeappointment");
        AssertNoLazyAssemblies("SpeechSynthesis");
        AssertNoLazyAssemblies("aboutme");
    }

    [Test]
    public void PathsWithSlashesOrCasing_AreStillSafe()
    {
        AssertNoLazyAssemblies("/file-transfer/receiver/123/");
        AssertNoLazyAssemblies("/Domino/Main");
    }
}
