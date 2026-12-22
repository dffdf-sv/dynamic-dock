# Native Windows architecture

## Core rule

Dynamic Dock is a normal standalone Windows desktop application. The existing MIT Dynamic Island implementation is adapted into a separate native Win32 helper executable bundled with the Tauri app. Its Windhawk lifecycle and settings APIs are replaced with local equivalents. Do not run inside Windhawk or inject into Explorer or other processes.

## Proposed stack

| Layer | Choice | Responsibility |
|---|---|---|
| Desktop shell | Tauri 2 | Window lifecycle, packaging, updater and secure frontend bridge |
| UI | React + TypeScript | Island, dock, dashboards and settings |
| App backend | Rust | Settings bridge, native-helper lifecycle and Windows Settings links |
| Island helper | C++20 / Win32 / COM / WinRT | Media, notifications, clipboard, file tray, transfers, weather, Bluetooth, privacy and hardware modules |
| Windows APIs | Win32 / COM / Windows Runtime | Media, audio, devices, shell, DWM and system metrics |
| Configuration | Versioned JSON | User preferences, module states, themes and layouts |

Tauri/WebView2 is the UI renderer; it is not a substitute for native Windows integration. Native commands must validate their arguments and return the actual result or an actionable error.

## Backend boundaries

Use narrow, testable interfaces for each capability:

- `media`: GlobalSystemMediaTransportControlsSessionManager and supported media-session controls.
- `audio`: Core Audio endpoint APIs for volume, mute and device changes.
- `display`: supported display brightness interfaces and DWM backdrop configuration.
- `radio`: Windows WLAN and Bluetooth radio/device APIs.
- `devices`: SetupAPI / Windows Runtime device enumeration and reported battery data.
- `metrics`: PDH, WMI, DXGI and other supported performance counters.
- `clipboard`: clipboard listener, safe content capture, retention and DPAPI-protected metadata.
- `notifications`: Windows notification APIs only after the required user permission is granted.
- `privacy`: supported Windows privacy/activity signals; show “Unavailable” rather than inventing activity when the OS provides no reliable signal.
- `transfers`: supported shell progress sources and optional, documented adapters; do not claim universal coverage.
- `weather`, `lyrics`, `lookup`: isolated optional network providers with independent opt-in switches.
- `settings`: schema versioning, migration, import/export and live configuration updates.

Each module should expose a capability check, current state, start/stop lifecycle, settings schema and diagnostic status.

## Window model

Use separate transparent, topmost windows for the island, dock and settings when required. Keep the interactive island region separate from click-through space. Window positioning must be monitor- and DPI-aware. Full-screen auto-hide and z-order management must not interfere with games or exclusive full-screen applications.

Do not replace the Windows taskbar in the initial release. A dock can run alongside it. Taskbar replacement is a later optional feature with an explicit recovery path.

## Native feature caveats

- Media session controls are available only for apps that publish Windows media sessions.
- Bluetooth battery reporting depends on device and driver support.
- Brightness control differs across internal panels, external monitors and hardware vendors.
- Camera/microphone activity and notification reading are permission/API dependent.
- Do Not Disturb controls vary by Windows version and available public interfaces.
- Transfer progress is not universally available for every app or protocol.
- Air quality, weather, lyrics, song recognition and lookup may send data to external providers; document each destination and the exact data sent.

Unavailable capabilities must be shown as unavailable, not simulated as successful.

## Privacy and security

- Clipboard history is off by default and has a visible pause/clear control.
- No microphone recording or song recognition without a user-initiated action and clear disclosure.
- Network-dependent modules are independently switchable.
- Keep app settings and caches local by default.
- Do not collect precise location for weather unless the user chooses a location method that requires it.
- Store secrets using Windows-protected storage, not plain-text settings.
- Validate every frontend-to-backend command.
- Avoid broad process injection, global hooks and administrator privileges unless a specific feature truly requires them.

## Build and release

Target Windows 10 and Windows 11, x64 first, with ARM64 support when native dependencies are validated. Provide signed installers where possible, versioned releases, crash diagnostics that users can inspect, and a clean uninstall path.


## Adapted Dynamic Island helper

The implementation in `src-tauri/native/dynamic_island.cpp` is adapted from the MIT-licensed Dynamic Island for Windows v1.5.1 source. The normal Windows process entry point starts the original native worker/render threads. `standalone_compat.hpp` implements the small Windhawk settings/storage/logging surface used by the source, backed by `%APPDATA%\\DynamicDock\\settings.json`, runtime overrides, and an app-local storage directory. A file watcher reloads settings without Windhawk.

The Tauri app launches the helper from its packaged resources and signals its named stop event when the settings app exits. The helper is built with CMake and included by the Tauri bundle as a resource. See `THIRD_PARTY_NOTICES.md` for attribution and the full MIT licence.
