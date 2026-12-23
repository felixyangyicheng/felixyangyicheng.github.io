using Capybara;
using Capybara.Startup;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");

// Service registrations, grouped by purpose under Capybara/Startup:
// HTTP clients, UI component libraries and application services.
builder.AddHttpStartup();
builder.AddUiStartup();
builder.AddAppStartup();

var app = builder.Build();

await app.RunAsync();
