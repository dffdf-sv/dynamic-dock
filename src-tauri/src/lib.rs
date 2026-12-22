use std::{
    collections::BTreeMap,
    env,
    fs,
    path::PathBuf,
    process::{Child, Command},
    sync::Mutex,
    thread,
    time::Duration,
};

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, RunEvent, WindowEvent,
};

#[derive(Default)]
struct NativeIslandProcess {
    child: Mutex<Option<Child>>,
    error: Mutex<Option<String>>,
}

fn settings_path() -> Result<PathBuf, String> {
    let root = env::var_os("APPDATA")
        .or_else(|| env::var_os("LOCALAPPDATA"))
        .ok_or_else(|| "Windows did not provide an APPDATA directory.".to_string())?;
    Ok(PathBuf::from(root).join("DynamicDock").join("settings.json"))
}

fn locate_native_helper(app: &AppHandle) -> Option<PathBuf> {
    let mut candidates = Vec::new();

    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join("native").join("dynamic-island-native.exe"));
        candidates.push(resource_dir.join("dynamic-island-native.exe"));
    }

    if let Ok(executable) = env::current_exe() {
        if let Some(parent) = executable.parent() {
            candidates.push(parent.join("native").join("dynamic-island-native.exe"));
            candidates.push(parent.join("dynamic-island-native.exe"));
            if let Some(grandparent) = parent.parent() {
                candidates.push(grandparent.join("native").join("dynamic-island-native.exe"));
            }
        }
    }

    if let Ok(current_dir) = env::current_dir() {
        // Cargo may start Tauri with either the repository root or src-tauri as
        // its working directory, so probe both layouts for local development.
        candidates.push(current_dir.join("native").join("dynamic-island-native.exe"));
        candidates.push(current_dir.join("src-tauri").join("native").join("dynamic-island-native.exe"));
    }

    candidates.into_iter().find(|candidate| candidate.is_file())
}

fn start_native_helper(app: &AppHandle) -> NativeIslandProcess {
    #[cfg(target_os = "windows")]
    {
        match locate_native_helper(app) {
            Some(path) => {
                use std::os::windows::process::CommandExt;
                let mut command = Command::new(&path);
                command.creation_flags(0x0800_0000);
                match command.spawn() {
                    Ok(child) => NativeIslandProcess {
                        child: Mutex::new(Some(child)),
                        error: Mutex::new(None),
                    },
                    Err(error) => NativeIslandProcess {
                        child: Mutex::new(None),
                        error: Mutex::new(Some(format!(
                            "Could not start the native island helper at {}: {error}",
                            path.display()
                        ))),
                    },
                }
            },
            None => NativeIslandProcess {
                child: Mutex::new(None),
                error: Mutex::new(Some(
                    "Native island helper was not found. Build src-tauri/native with CMake first."
                        .to_string(),
                )),
            },
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        NativeIslandProcess {
            child: Mutex::new(None),
            error: Mutex::new(Some(
                "The native Dynamic Island integrations currently require Windows.".to_string(),
            )),
        }
    }
}

#[cfg(target_os = "windows")]
fn signal_native_helper_stop() {
    use std::ffi::c_void;

    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn OpenEventW(access: u32, inherit_handle: i32, name: *const u16) -> *mut c_void;
        fn SetEvent(event: *mut c_void) -> i32;
        fn CloseHandle(handle: *mut c_void) -> i32;
    }

    let name: Vec<u16> = "Local\\DynamicDock_NativeIsland_Stop"
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();

    unsafe {
        let event = OpenEventW(0x0002, 0, name.as_ptr());
        if !event.is_null() {
            let _ = SetEvent(event);
            let _ = CloseHandle(event);
        }
    }
}

fn stop_native_helper(state: &NativeIslandProcess) {
    #[cfg(target_os = "windows")]
    signal_native_helper_stop();

    if let Ok(mut guard) = state.child.lock() {
        if let Some(mut child) = guard.take() {
            // Give the native helper a short window to stop its threads cleanly.
            for _ in 0..30 {
                match child.try_wait() {
                    Ok(Some(_)) => return,
                    Ok(None) => thread::sleep(Duration::from_millis(100)),
                    Err(_) => break,
                }
            }
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

#[tauri::command]
fn open_windows_settings(page: String) -> Result<(), String> {
    let uri = match page.as_str() {
        "wifi" => "ms-settings:network-wifi",
        "bluetooth" => "ms-settings:bluetooth",
        "sound" => "ms-settings:sound",
        "display" => "ms-settings:display",
        "notifications" => "ms-settings:notifications",
        "battery" => "ms-settings:powersleep",
        "network" => "ms-settings:network-status",
        _ => return Err("Unsupported Windows Settings page.".to_string()),
    };

    #[cfg(target_os = "windows")]
    {
        Command::new("cmd.exe")
            .args(["/C", "start", "", uri])
            .spawn()
            .map(|_| ())
            .map_err(|error| format!("Could not open Windows Settings: {error}"))
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = uri;
        Err("Windows Settings shortcuts are available only on Windows.".to_string())
    }
}

#[tauri::command]
fn open_windhawk_settings() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let mut candidates = Vec::new();
        if let Some(root) = env::var_os("ProgramFiles") {
            candidates.push(PathBuf::from(root).join("Windhawk").join("windhawk.exe"));
        }
        if let Some(root) = env::var_os("ProgramFiles(x86)") {
            candidates.push(PathBuf::from(root).join("Windhawk").join("windhawk.exe"));
        }
        if let Some(root) = env::var_os("LOCALAPPDATA") {
            let root = PathBuf::from(root);
            candidates.push(root.join("Programs").join("Windhawk").join("windhawk.exe"));
            candidates.push(root.join("Windhawk").join("windhawk.exe"));
        }
        if let Some(path) = candidates.into_iter().find(|path| path.is_file()) {
            return Command::new(path)
                .spawn()
                .map(|_| ())
                .map_err(|error| format!("Could not open Windhawk: {error}"));
        }
        Command::new("windhawk.exe")
            .spawn()
            .map(|_| ())
            .map_err(|_| "Windhawk was not found. Install it or open its settings from the Start menu.".to_string())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("Windhawk is available only on Windows.".to_string())
    }
}

#[tauri::command]
fn get_native_settings() -> Result<BTreeMap<String, String>, String> {
    let path = settings_path()?;
    if !path.exists() {
        return Ok(BTreeMap::new());
    }

    let contents = fs::read_to_string(&path)
        .map_err(|error| format!("Could not read Dynamic Dock settings: {error}"))?;
    serde_json::from_str(&contents)
        .map_err(|error| format!("Dynamic Dock settings file is invalid JSON: {error}"))
}

#[tauri::command]
fn save_native_setting(key: String, value: String) -> Result<(), String> {
    if key.trim().is_empty() || key.len() > 160 || key.contains('\0') {
        return Err("Invalid setting key.".to_string());
    }

    let path = settings_path()?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|error| format!("Could not create the settings directory: {error}"))?;
    }

    let mut settings: serde_json::Map<String, serde_json::Value> = if path.exists() {
        let contents = fs::read_to_string(&path)
            .map_err(|error| format!("Could not read Dynamic Dock settings: {error}"))?;
        serde_json::from_str(&contents)
            .map_err(|error| format!("Dynamic Dock settings file is invalid JSON: {error}"))?
    } else {
        serde_json::Map::new()
    };

    settings.insert(key, serde_json::Value::String(value));
    let serialized = serde_json::to_string_pretty(&settings)
        .map_err(|error| format!("Could not serialise Dynamic Dock settings: {error}"))?;
    fs::write(&path, serialized)
        .map_err(|error| format!("Could not save Dynamic Dock settings: {error}"))
}

#[tauri::command]
fn get_runtime_info(app: AppHandle) -> RuntimeInfo {
    let (helper_running, helper_error) = if let Some(state) = app.try_state::<NativeIslandProcess>() {
        let running = state
            .child
            .lock()
            .ok()
            .and_then(|mut child| child.as_mut().map(|process| process.try_wait().map(|status| status.is_none()).unwrap_or(false)))
            .unwrap_or(false);
        let error = state.error.lock().ok().and_then(|value| value.clone());
        (running, error)
    } else {
        (false, Some("Native helper has not been started.".to_string()))
    };

    RuntimeInfo {
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
        windhawk_required: false,
        native_helper_running: helper_running,
        native_helper_error: helper_error,
        integration_stage: if helper_running {
            "native-integrations"
        } else {
            "desktop-shell"
        }
        .to_string(),
    }
}

#[derive(serde::Serialize)]
struct RuntimeInfo {
    app_version: String,
    platform: String,
    windhawk_required: bool,
    native_helper_running: bool,
    native_helper_error: Option<String>,
    integration_stage: String,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            open_windows_settings,
            open_windhawk_settings,
            get_native_settings,
            save_native_setting,
            get_runtime_info
        ])
        .setup(|app| {
            let process = start_native_helper(app.handle());
            app.manage(process);

            let open_item = MenuItem::with_id(app, "open", "Open Dynamic Dock", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Dynamic Dock", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &quit_item])?;
            let icon = app.default_window_icon().cloned()
                .ok_or("Dynamic Dock tray icon is missing")?;

            TrayIconBuilder::new()
                .icon(icon)
                .menu(&menu)
                .tooltip("Dynamic Dock")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Dynamic Dock");

    app.run(|app_handle, event| match event {
        RunEvent::WindowEvent {
            label,
            event: WindowEvent::CloseRequested { api, .. },
            ..
        } if label == "main" => {
            api.prevent_close();
            if let Some(window) = app_handle.get_webview_window("main") {
                let _ = window.hide();
            }
        }
        RunEvent::Exit => {
            if let Some(state) = app_handle.try_state::<NativeIslandProcess>() {
                stop_native_helper(&state);
            }
        }
        _ => {}
    });
}
