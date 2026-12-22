use std::process::Command;
use tauri::{Manager, PhysicalPosition};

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
fn get_runtime_info() -> RuntimeInfo {
    RuntimeInfo {
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
        windhawk_required: false,
        integration_stage: "foundation".to_string(),
    }
}

#[derive(serde::Serialize)]
struct RuntimeInfo {
    app_version: String,
    platform: String,
    windhawk_required: bool,
    integration_stage: String,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            open_windows_settings,
            get_runtime_info
        ])
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(Some(monitor)) = window.primary_monitor() {
                    if let Ok(window_size) = window.outer_size() {
                        let monitor_position = monitor.position();
                        let monitor_size = monitor.size();
                        let x = monitor_position.x
                            + ((monitor_size.width as i32 - window_size.width as i32) / 2);
                        let y = monitor_position.y + 12;
                        let _ = window.set_position(PhysicalPosition::new(x, y));
                    }
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Dynamic Dock");
}
