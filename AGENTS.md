# Development instructions

- The target is a standalone Windows desktop application.
- Never add a Windhawk dependency, Windhawk runtime, Windhawk mod loader, or Windhawk-only API.
- Prefer Rust + Tauri 2 + React/TypeScript, with native Windows APIs behind the Rust backend.
- Use Bloom as a design reference only. Do not copy its GPL-3.0-only source code, assets, icons, or bundled resources.
- Dynamic Island for Windows is MIT-licensed. If source code is copied or adapted, preserve its copyright and full MIT permission notice in the repository's third-party notices, add attribution to affected source files where practical, and record the upstream path and modifications.
- Do not copy the entire `.wh.cpp` file into the app. Extract or port only isolated components that can operate without Windhawk; otherwise reimplement the feature against documented Windows APIs.
- Never claim a Windows control or module works unless the native backend actually changes or reads the real Windows state.
- Use capability detection and report unsupported features honestly.
- Make optional integrations independent and privacy-controlled.
- Keep clipboard history, microphone-based recognition and external network features opt-in.
- Do not silently require administrator privileges.
- Maintain settings migrations and test module failure/recovery paths.
