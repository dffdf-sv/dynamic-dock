# Third-party notices

## Dynamic Island for Windows

- Upstream project: https://github.com/devcode90/Dynamic-Island-for-Windows
- Upstream source: `dynamic-island-for-windows.wh.cpp`
- Upstream licence: MIT
- Copyright: Copyright (c) 2026 devcode90

Dynamic Dock incorporates an adapted copy of the upstream `dynamic-island-for-windows.wh.cpp` source at upstream commit `34dc423f8359693bd87b15cda9a3fb8742cb04f8` (v1.5.1). The adapted source is located at `src-tauri/native/dynamic_island.cpp`; the local compatibility layer is `src-tauri/native/standalone_compat.hpp`, and extracted default settings are in `src-tauri/native/standalone_defaults.hpp`.

The port removes Windhawk metadata and its tool-mod launcher, adds a normal Win32 `wWinMain` process entry point, replaces Windhawk settings/storage/logging calls with local JSON and AppData-backed equivalents, and reloads configuration when the settings file changes. The original Windows media, notifications, clipboard, file tray, transfer, weather, Bluetooth, privacy, hardware, lyrics, visualisation and rendering logic remains the implementation basis. Separate volume and brightness flyout banners are disabled in the Dynamic Dock defaults in favour of the Bloom-style quick-control area.

No Windhawk executable, runtime, mod loader, process injection or Windhawk API library is required. The upstream copyright and complete MIT permission notice below apply to the adapted code.

### MIT licence

MIT License

Copyright (c) 2026 devcode90

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Bloom

- Reference project: https://github.com/little-systems/bloom
- Upstream licence: GPL-3.0-only

Bloom is a visual and product-design reference only. No Bloom source code or assets are intended to be copied into this repository. If that changes, review GPL-3.0-only obligations before integrating or distributing any covered code.
