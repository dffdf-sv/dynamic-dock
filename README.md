# Dynamic Dock

A standalone Windows desktop companion combining Bloom-style desktop controls and customisation with the feature set of Dynamic Island for Windows.

**No Windhawk dependency.** Dynamic Dock is intended to run as its own application and communicate with Windows through native APIs.

## Product direction

- An animated, expandable top-screen island for media, alerts, widgets and quick actions.
- A configurable desktop dock with app launching, running-app indicators and window previews.
- A customisable Quick Control Centre for common Windows settings.
- Optional modules for media, lyrics, notifications, clipboard, file tray, transfers, weather, calendar, Bluetooth, privacy indicators and hardware monitoring.
- Quick Lookup searches installed apps, WinSCP's saved Recent Sites names, and file names in common user folders (Desktop, Documents, Downloads, Pictures, Music, Videos and available OneDrive folders). The local index stores file names and locations, not document contents or saved connection credentials. Email, calendar and contact queries can be handed to Windows Search scopes, which use the Windows Search index.
- Quick Lookup calculates arithmetic and percentages, converts common units locally, and converts currencies using the latest available Frankfurter reference rates. It displays definitions and summaries from dictionary/Wiktionary/Wikipedia APIs, with an in-panel Google search action when those sources have no result.
- Press Space on a selected file to open its registered Windows Shell preview handler in a separate Quick Look window (supported only for file types with an installed preview handler). Press Tab on a selected result for contextual actions such as opening/copying a file, launching Focus or Clock alarms, searching email/calendar/contacts, or opening a mail draft.
- A complete settings application with live changes, themes, layouts, shortcuts and module management.
- Native Windows integration, with explicit permission and privacy controls.

## Technology direction

- **Desktop shell:** Tauri 2
- **Application backend:** Rust
- **Interface:** React + TypeScript
- **Windows integration:** native Win32, COM and Windows Runtime APIs where supported
- **Configuration:** versioned local settings, with import/export support

The interface may use WebView2 through Tauri, but operating-system functionality must be implemented by the app's own native backend. Do not require Windhawk, a Windhawk host, a Windhawk mod loader, or injected Windhawk code.

## Design references

- [Bloom](https://github.com/little-systems/bloom) — visual direction for the island, command centre, dock, physics-driven transitions and customisation. This is a design reference; do not copy Bloom source code or assets.
- [Dynamic Island for Windows](https://github.com/devcode90/Dynamic-Island-for-Windows) — MIT-licensed native feature implementation adapted into the standalone helper.

## Documentation

- [Feature specification](docs/FEATURES.md)
- [Native architecture](docs/ARCHITECTURE.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Run locally

Requirements: Windows 10/11, Node.js 22+, Rust stable, CMake 3.24+ and the Visual Studio C++ build tools.

```powershell
cmake -S src-tauri/native -B src-tauri/native/build -A x64
cmake --build src-tauri/native/build --config Release --parallel
npm install
npm run tauri -- dev
```

Create a production frontend build with `npm run build`. Create Windows NSIS and MSI installers with `npm run tauri -- build`. The native helper is bundled as an application resource and launched by the Tauri settings app.

The standalone C++ helper adapts the MIT Dynamic Island for Windows implementation. Its Windhawk metadata/loader lifecycle has been replaced with a normal Win32 executable entry point, a local JSON settings bridge, and a settings file watcher. A larger volume slider appears on the left screen edge and a brightness slider on the right when their hardware keys are pressed. Each fades away after five seconds and reappears on the next key press; both use black Bloom-inspired surfaces. When the Volume or Brightness module is enabled, a keyboard hook handles standard media keys and an Explorer event watcher hides the compact Windows volume/brightness flyouts, including firmware brightness OSDs. WMI provides a brightness read fallback on laptops that do not expose the legacy LCD interface, and key/OSD events wake the side slider even when the level is already at its limit. The top Dynamic Island stays in its configured position. The expanded island includes Quick Controls shortcuts for Wi-Fi, Bluetooth, sound, display, focus and power. Closing the settings window leaves the island running in the Windows system tray; use the tray menu to reopen settings or quit.

## Publishing a GitHub Release

The `.github/workflows/release.yml` workflow builds the Windows x64 NSIS `.exe` and MSI `.msi` installers, generates `SHA256SUMS.txt`, and attaches all three files to a GitHub Release.

To publish from GitHub, open **Actions → Build and publish Dynamic Dock release → Run workflow**, enter a version such as `v0.1.0`, and choose whether it is a pre-release. The workflow publishes the release only after both installers build successfully.

Alternatively, push a version tag:

```powershell
git tag v0.1.0
git push origin v0.1.0
```

Use a new version for each published release. The workflow writes the same semantic version into the npm package, Tauri config and Cargo package before compiling, so the About page shows the installed release version. The workflow refuses to overwrite release assets that already exist.

## Development status

The repository started empty. It now contains the React/Tauri settings application, a standalone native Dynamic Island helper adapted from the MIT upstream project, a local settings bridge, CMake build files and GitHub Actions for Windows installers.

## Licensing

The repository does not yet declare an overall project licence. Third-party components retain their original licences. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Do not remove or replace third-party copyright and licence notices when adapting code.
