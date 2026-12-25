// EPUB Reader - Rust backend
// Initializes Tauri plugins and thin file-access commands for persisted Library entries (ADR-012).
use std::path::Path;

fn is_valid_epub_path(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.eq_ignore_ascii_case("epub"))
        .unwrap_or(false)
}

#[tauri::command]
fn check_epub_exists(path: String) -> bool {
    let p = Path::new(&path);
    is_valid_epub_path(p) && p.is_file()
}

#[tauri::command]
fn read_epub_file(path: String) -> Result<tauri::ipc::Response, String> {
    let p = Path::new(&path);
    if !is_valid_epub_path(p) {
        return Err("Đường dẫn không phải file EPUB hợp lệ.".to_string());
    }
    if !p.is_file() {
        return Err("Không tìm thấy file EPUB gốc. File có thể đã bị di chuyển, đổi tên hoặc xóa.".to_string());
    }
    let bytes = std::fs::read(p)
        .map_err(|err| format!("Không thể đọc file EPUB: {err}"))?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![check_epub_exists, read_epub_file])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
