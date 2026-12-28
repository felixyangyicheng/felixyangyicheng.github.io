# Capybara — felixyangyicheng.github.io

Personal site and component demos built with **Blazor WebAssembly (.NET 11)**, published to
GitHub Pages at <https://felixyangyicheng.github.io>.

## Highlights

- File transfer over WebRTC with a SignalR relay fallback (QR-code pairing)
- Domino game (SignalR), flag and dog-breed guessing games
- NHTSA VPIC vehicle-data demos, ApexCharts samples, calendar / appointments
- Push notifications (PWA), speech-synthesis demos, hash checker (MD5 / SHA-1 / SHA-256)
- French technical documentation served from `Capybara/Docs`

## Run locally

Requires a .NET 11 SDK in the `11.0.1xx` feature band (see `global.json`,
`rollForward: latestFeature` — 11.0.100 or newer).

```bash
dotnet run --project Capybara --launch-profile https
```

The `https` profile (https://localhost:7071, see `Capybara/Properties/launchSettings.json`)
matches the `rootPath` value the dev-build pages expect.

## Test

```bash
dotnet test
```

## Deployment

Pushes to `master` trigger [`.github/workflows/dotnet.yml`](.github/workflows/dotnet.yml):
a cheap `package-health` audit job plus restore → vulnerable-package gate → build →
test (with coverage artifact) → publish (AOT) → deploy the `wwwroot` output to Pages as a
workflow artifact (`actions/upload-pages-artifact` + `actions/deploy-pages`). The weekly
Sunday schedule only re-runs the audit. Dependabot (`.github/dependabot.yml`) opens
weekly PRs for NuGet packages and GitHub Actions.

## Project layout

| Path | Purpose |
| ---- | ------- |
| `Capybara/` | Blazor WebAssembly app (pages, components, services) |
| `Capybara/Startup/` | Service registrations grouped by purpose: HTTP, UI libraries, app services |
| `Capybara.Test/` | bunit / NUnit test project |
| `Capybara/Docs/` | French markdown documentation |

## License

[MIT](LICENSE) — © felixyangyicheng
