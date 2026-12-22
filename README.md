# Dynamic Dock

A standalone Windows desktop companion combining Bloom-style desktop controls and customisation with the feature set of Dynamic Island for Windows.

**No Windhawk dependency.** Dynamic Dock is intended to run as its own application and communicate with Windows through native APIs.

## Product direction

- An animated, expandable top-screen island for media, alerts, widgets and quick actions.
- A configurable desktop dock with app launching, running-app indicators and window previews.
- A customisable Quick Control Centre for common Windows settings.
- Optional modules for media, lyrics, notifications, clipboard, file tray, transfers, weather, calendar, Bluetooth, privacy indicators and hardware monitoring.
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
- [Dynamic Island for Windows](https://github.com/devcode90/Dynamic-Island-for-Windows) — feature reference and MIT-licensed source for any individual implementation components deliberately adapted into this project.

## Documentation

- [Feature specification](docs/FEATURES.md)
- [Native architecture](docs/ARCHITECTURE.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Run locally

Requirements: Windows 10/11, Node.js 22+, and the Rust stable toolchain with the Windows C++ build tools installed.

```powershell
npm install
npm run tauri -- dev
```

Create a production frontend build with `npm run build`. Create a Windows installer with `npm run tauri -- build`.

The current shell includes an expandable island, four starter themes, a Modules overview, and shortcuts that open the relevant Windows Settings pages. The live OS integrations are not implemented yet.

## Development status

This repository was empty when selected as the project base. These initial commits establish the product requirements, architecture boundaries and third-party licence handling. The application implementation and Windows integrations have not yet been added.

## Licensing

The repository does not yet declare an overall project licence. Third-party components retain their original licences. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Do not remove or replace third-party copyright and licence notices when adapting code.
