// Prevents this file from being compiled as a binary
#![allow(unused)]

mod pty_manager;
mod ai_proxy;
mod commands;
mod file_watcher;

use pty_manager::PtyManager;
use ai_proxy::{Message, Tool, stream_ai};
use commands::{read_file, write_file, list_directory, search_files, get_machine_id, write_pty, resize_pty, kill_pty, list_pty_sessions, read_terminal_output};
use file_watcher::watch_directory;
use tauri::{Manager, State};

/// Allocate a hidden console for ConPTY on Windows.
/// Tauri apps use `windows_subsystem = "windows"`, which means no console is attached.
/// ConPTY (CreatePseudoConsole) requires a console attachment, otherwise it crashes
/// with STATUS_DLL_INIT_FAILED (0xc0000142) when spawning child processes.
/// The console created by AllocConsole() is hidden (no window shown), so it's invisible to users.
#[cfg(windows)]
fn ensure_console_attached() {
    use windows_sys::Win32::System::Console::AllocConsole;
    // AllocConsole returns FALSE if a console is already attached — safe to ignore
    unsafe { AllocConsole() };
}

#[cfg(not(windows))]
fn ensure_console_attached() {
    // Unix: no console attachment needed; PTY works via openpty
}

/// Spawn a new PTY session
#[tauri::command]
fn spawn_pty(
    id: String,
    shell: String,
    cwd: String,
    app_handle: tauri::AppHandle,
    pty_manager: State<'_, PtyManager>,
) -> Result<(), String> {
    pty_manager.spawn_pty(id, shell, cwd, app_handle)
}

/// Stream AI request (async command)
#[tauri::command]
async fn stream_ai_command(
    app_handle: tauri::AppHandle,
    provider: String,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
    tools: Vec<Tool>,
) -> Result<(), String> {
    stream_ai(app_handle, provider, base_url, api_key, model, messages, tools).await
}

/// Start watching a directory
#[tauri::command]
fn start_watch(path: String, app_handle: tauri::AppHandle) -> Result<(), String> {
    watch_directory(path, app_handle)
}

pub fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_stronghold::Builder::new(|_| {
            // Password derivation — in production, derive from machine ID
            b"vibeterminal-default-key".to_vec()
        }).build())
        .setup(|app| {
            // Allocate hidden console for ConPTY (Windows only)
            ensure_console_attached();
            // Register PtyManager as managed state
            app.manage(PtyManager::new());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            spawn_pty,
            write_pty,
            resize_pty,
            kill_pty,
            list_pty_sessions,
            read_terminal_output,
            read_file,
            write_file,
            list_directory,
            search_files,
            get_machine_id,
            stream_ai_command,
            start_watch,
        ])
        .run(tauri::generate_context!())
        .expect("error while running VibeTerminal");
}
