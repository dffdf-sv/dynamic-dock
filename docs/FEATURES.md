# Dynamic Dock feature specification

## 1. Desktop island

- Collapsed, expanded and compact-strip states.
- Expand by hover, click, media events or notifications; configurable per trigger.
- Switch between modules by scroll, swipe, tab buttons or keyboard shortcuts.
- Position at top/bottom and left/centre/right, with independent collapsed and expanded offsets.
- Per-monitor placement, monitor selection and follow-cursor option.
- Pin expanded, hide/show shortcut and full-screen auto-hide.
- Click-through behaviour outside interactive regions.
- Respect maximised windows, taskbar state, DPI scaling and display changes.
- Spring-based transitions with selectable Smooth, Default, Bouncy and Snappy motion.
- Refresh-rate-aware rendering and reduced-motion mode.

## 2. Dock

- Optional standalone bottom dock; do not require replacing Explorer or the Windows taskbar for the first release.
- Pinned and running application icons.
- Drag-to-reorder and context menus.
- Hover window thumbnails and grouped windows.
- Start, Task View, tray overflow and optional folder/drive shortcuts.
- Fixed, smart-auto-hide and edge-peek modes.
- Per-monitor visibility, size, spacing and alignment.
- Optional taskbar-replacement mode only after it can be implemented safely and Explorer recovery is reliable.

## 3. Quick Control Centre

Controls should call Windows APIs and show their real state. A visual toggle must never pretend a setting changed when Windows rejected the operation.

- Wi-Fi: radio state, available networks and connection launch/management where supported.
- Bluetooth: radio toggle, connected devices and device battery where Windows reports it.
- Audio: master volume, mute, default output and input device selection.
- Microphone: default capture-device mute and current state.
- Brightness: supported internal-display brightness controls.
- Do Not Disturb / notification focus: show or change state only where the installed Windows version exposes a supported API.
- Battery and power mode.
- Quick links to Windows Settings for operations not safely exposed by public APIs.

## 4. Media

- Global media sessions and source switching.
- Play, pause, previous, next, seek and track-position display where the session supports them.
- Album artwork, title, artist, album and app identity.
- Optional collapsed-island progress and audio visualiser.
- Lyrics tab and collapsed live-line display.
- Configurable lyric timing offset and local cache.
- Optional song recognition, disabled by default and requiring explicit user action before audio is sent to a recognition service.
- Per-app media exclusions and track-change animation controls.

## 5. Notifications and system events

- Optional Windows notification integration, subject to Windows permission and API limitations.
- Separate controls for Windows notifications and Dynamic Dock's own alerts.
- USB connect/disconnect, battery low/charging, Caps Lock and Num Lock events.
- Larger left-edge volume and right-edge brightness sliders that wake on their respective hardware keys and fade away after five seconds, including presses at 0% / 100%.
- The Volume and Brightness modules suppress the compact Explorer-hosted Windows OSD flyouts while enabled; firmware brightness hotkeys are detected through the Shell OSD event as well as standard virtual keys.
- Camera and microphone activity indicators where Windows exposes reliable activity information.
- Quiet hours / Do Not Disturb awareness.
- Per-app notification exclusions.

## 6. Files, clipboard and transfers

- File Tray: drag files onto the island, open them, drag them back out and remove individual entries.
- File Tray stores file references rather than silently moving user files.
- Optional clipboard history for text, images and files.
- Quick Lookup indexes file names and containing folders under Desktop, Documents, Downloads, Pictures, Music, Videos and available OneDrive folders; it does not index document contents. Email, calendar and contact searches are handed to Windows Search scopes and depend on the Windows Search index.
- Clipboard history off by default; local retention controls and clear-all action.
- Encrypt clipboard metadata using Windows DPAPI where practical; disclose that image files stored separately need their own protection.
- Transfer monitoring for supported Windows shell and application sources.
- Progress, speed, completion, failure and optional history.
- Clearly disclose that no universal public Windows API exposes every third-party application's download or upload progress.

## 7. Dashboards and widgets

- Calendar with locale-aware first day of week.
- Focus / Pomodoro timer with configurable work and break intervals.
- Weather, hourly forecast, sunrise/sunset and moon phase.
- Optional air-quality view.
- Hardware monitor: CPU, memory, GPU, disk and network.
- Bluetooth device list and battery levels.
- Quick Lookup: installed-app launch, WinSCP Recent Sites search and launch, local filename search, Windows settings shortcuts, and Windows Search scopes for email, calendar and contacts. It calculates arithmetic and percentages, converts common units locally, and uses Frankfurter's latest available reference rates for currency conversions. Dictionary/Wiktionary/Wikipedia API definitions and summaries remain available, with an in-panel Open Google action when those APIs return no result. Press Space on a selected file to use its installed Windows Shell preview handler, or Tab for contextual actions. Preview support depends on a handler being installed for that file type. WinSCP search reads saved site names only, not stored passwords or connection settings.

## 8. Customisation

- Shapes: Pill, Notch and compact Windows-inspired strip.
- Position, dimensions, scale, offsets and corner radius.
- Built-in palettes and user-defined colours.
- HEX colours including alpha transparency.
- Acrylic / blur material where supported by DWM and system transparency settings.
- Text font, weight, scale and icon style.
- Dock icon size, spacing, position and auto-hide mode.
- Module enable/disable, ordering and per-module visibility.
- Twelve/twenty-four-hour clock, seconds and custom date format.
- Visualiser type, progress-bar style and album-art accent.
- Animation profile, duration, refresh target and reduced-motion option.
- Keyboard shortcuts, all opt-in and conflict-checked.
- Theme and layout import/export.
- Settings persisted across app restarts and safely migrated across versions.

## 9. Settings application

Suggested categories:

1. General
2. Island
3. Dock
4. Quick Controls
5. Appearance
6. Media
7. Notifications
8. Modules
9. Shortcuts
10. Animations & Performance
11. Privacy
12. Integrations
13. About

Changes should apply live where possible. Settings must explain when a Windows API, permission, hardware capability or OS version prevents a feature from working.

## 10. Performance and reliability

- Event-driven notifications and device listeners where possible.
- Avoid high-frequency polling when a Windows event API exists.
- Suspend visualisers and expensive work when hidden or idle.
- Avoid persistent CPU usage while the island is collapsed and idle.
- Handle sleep/resume, monitor changes, DPI changes, audio-device changes and Explorer restarts.
- Never crash the desktop shell if an optional module fails.
- Each module must fail independently and expose a useful diagnostic message.
