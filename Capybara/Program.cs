using Capybara;
using Capybara.Services;
using Capybara.Startup;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

var builder = WebAssemblyHostBuilder.CreateDefault(args);

// When the app is pre-rendered at publish time (BlazorWasmPreRendering.Build,
// WebAssemblyPrerendered mode), the root components are already described by
// the pre-rendered HTML: only register them on a cold start.
if (!builder.RootComponents.Any())
{
    builder.RootComponents.Add<App>("#app");
    builder.RootComponents.Add<HeadOutlet>("head::after");
}

// Service registration extracted into a static local function: the
// pre-rendering server (BlazorWasmPreRendering.Build) looks for and calls
// ConfigureServices() when it pre-renders the app during `dotnet publish`.
ConfigureServices(builder.Services, builder.HostEnvironment, builder.Configuration);

var app = builder.Build();

// Download the lazy-loaded assemblies required by the current URL before the
// first render, so pre-rendered pages do not flicker while fetching them.
var lazyLoader = app.Services.GetRequiredService<LazyLoader>();
await lazyLoader.PreloadAsync();

await app.RunAsync();

static void ConfigureServices(IServiceCollection services, IWebAssemblyHostEnvironment hostEnvironment, IConfiguration configuration)
{
    // HTTP clients, UI component libraries and application services,
    // grouped by purpose under Capybara/Startup.
    services.AddHttpServices(hostEnvironment, configuration);
    services.AddUiServices();
    services.AddAppServices();
}
