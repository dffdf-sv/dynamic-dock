# Development instructions

- The target is a standalone Windows desktop application.
- Never add a Windhawk dependency, Windhawk runtime, Windhawk mod loader, or Windhawk-only API.
- Prefer Rust + Tauri 2 + React/TypeScript, with native Windows APIs behind the Rust backend.
- Use Bloom as a design reference only. Do not copy its GPL-3.0-only source code, assets, icons, or bundled resources.
- Dynamic Island for Windows is MIT-licensed. If source code is copied or adapted, preserve its copyright and full MIT permission notice in the repository's third-party notices, add attribution to affected source files where practical, and record the upstream path and modifications.
- The MIT-licensed Dynamic Island source is permitted to be adapted directly. Keep its source attribution and full MIT notice in `THIRD_PARTY_NOTICES.md`. Do not add a Windhawk host, mod loader or process injection; use the standalone Win32 process and local compatibility layer.
- Preserve feature functionality from the upstream native implementation where possible. Never claim a Windows control or module works unless the native helper actually reads or changes the real Windows state.
- Use capability detection and report unsupported features honestly.
- Make optional integrations independent and privacy-controlled.
- Keep clipboard history, microphone-based recognition and external network features opt-in.
- Do not silently require administrator privileges.
- Maintain settings migrations and test module failure/recovery paths.
