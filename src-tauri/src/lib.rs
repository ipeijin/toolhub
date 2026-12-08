use tauri_plugin_dialog::DialogExt;

fn safe_filename(filename: &str) -> &str {
    let name = filename
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or("download")
        .trim();
    if name.is_empty() {
        "download"
    } else {
        name
    }
}

fn file_extension(filename: &str) -> Option<&str> {
    let ext = filename.rsplit_once('.')?.1;
    if ext.is_empty() || ext.len() > 8 || !ext.bytes().all(|b| b.is_ascii_alphanumeric()) {
        return None;
    }
    Some(ext)
}

/// Shows the native save dialog, then writes only the path the user picked.
#[tauri::command]
async fn save_download(
    app: tauri::AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<bool, String> {
    let name = safe_filename(&filename).to_string();
    let mut dialog = app.dialog().file().set_file_name(&name);
    if let Some(ext) = file_extension(&name) {
        dialog = dialog.add_filter(ext.to_uppercase(), &[ext]);
    }

    // Async commands run off the main thread, which is required for the blocking dialog.
    let Some(picked) = dialog.blocking_save_file() else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(|err| err.to_string())?;
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|err| err.to_string())?;
        }
    }
    std::fs::write(path, bytes).map_err(|err| err.to_string())?;
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .invoke_handler(tauri::generate_handler![save_download])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            {
                app.set_menu(tauri::menu::Menu::default(app.handle())?)?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
