mod commands;

use commands::ClaudeProcess;
use std::sync::{Arc, Mutex};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(ClaudeProcess(Arc::new(Mutex::new(None))))
        .invoke_handler(tauri::generate_handler![
            commands::check_claude_cli,
            commands::send_message,
            commands::cancel_message,
            commands::read_file_tree,
            commands::read_file_content,
            commands::write_file_content,
            commands::open_directory,
            commands::reveal_in_finder,
            commands::create_file,
            commands::create_directory,
            commands::rename_file,
            commands::delete_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
