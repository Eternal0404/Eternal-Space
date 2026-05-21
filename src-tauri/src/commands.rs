use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{self, Read};
use std::path::Path;
use tauri::State;

use crate::pty_manager::PtyManager;

/// File entry for directory listing
#[derive(Serialize, Deserialize, Clone)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub children: Option<Vec<FileEntry>>,
}

/// Read a file's contents
#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    let path = Path::new(&path);
    if !path.exists() {
        return Err(format!("File not found: {}", path.display()));
    }
    if !path.is_file() {
        return Err(format!("Not a file: {}", path.display()));
    }
    fs::read_to_string(path).map_err(|e| format!("Failed to read file: {}", e))
}

/// Write content to a file (creates if not exists)
#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    let path = Path::new(&path);
    if let Some(parent) = path.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| format!("Failed to create directory: {}", e))?;
        }
    }
    fs::write(path, content).map_err(|e| format!("Failed to write file: {}", e))
}

/// List directory contents (recursive)
#[tauri::command]
pub fn list_directory(path: String) -> Result<Vec<FileEntry>, String> {
    let path = Path::new(&path);
    if !path.exists() {
        return Err(format!("Path not found: {}", path.display()));
    }
    if !path.is_dir() {
        return Err(format!("Not a directory: {}", path.display()));
    }
    read_dir_recursive(path, path.to_str().unwrap_or(""))
}

fn read_dir_recursive(dir: &Path, base: &str) -> Result<Vec<FileEntry>, String> {
    let mut entries = Vec::new();
    let dir_entries = fs::read_dir(dir).map_err(|e| format!("Failed to read directory: {}", e))?;

    for entry in dir_entries {
        let entry = entry.map_err(|e| format!("Failed to read entry: {}", e))?;
        let file_type = entry
            .file_type()
            .map_err(|e| format!("Failed to get file type: {}", e))?;
        let name = entry.file_name().to_string_lossy().to_string();
        let full_path = entry.path();
        let relative_path = full_path
            .strip_prefix(Path::new(base))
            .unwrap_or(&full_path)
            .to_string_lossy()
            .to_string();

        if file_type.is_dir() {
            let children = read_dir_recursive(&full_path, base).ok();
            entries.push(FileEntry {
                name,
                path: relative_path,
                is_dir: true,
                children,
            });
        } else {
            entries.push(FileEntry {
                name,
                path: relative_path,
                is_dir: false,
                children: None,
            });
        }
    }

    // Sort: directories first, then alphabetically
    entries.sort_by(|a, b| {
        if a.is_dir && !b.is_dir {
            std::cmp::Ordering::Less
        } else if !a.is_dir && b.is_dir {
            std::cmp::Ordering::Greater
        } else {
            a.name.to_lowercase().cmp(&b.name.to_lowercase())
        }
    });

    Ok(entries)
}

/// Search for a text pattern in files within a directory
#[tauri::command]
pub fn search_files(dir: String, pattern: String) -> Result<Vec<String>, String> {
    let dir = Path::new(&dir);
    if !dir.exists() {
        return Err(format!("Directory not found: {}", dir.display()));
    }
    let mut results = Vec::new();
    search_in_dir(dir, &pattern, &mut results)?;
    Ok(results)
}

fn search_in_dir(dir: &Path, pattern: &str, results: &mut Vec<String>) -> Result<(), String> {
    let entries = fs::read_dir(dir).map_err(|e| format!("Failed to read directory: {}", e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read entry: {}", e))?;
        let path = entry.path();
        if path.is_dir() {
            // Skip hidden and common non-source directories
            let name = entry.file_name();
            let name_str = name.to_string_lossy();
            if name_str.starts_with('.')
                || name_str == "node_modules"
                || name_str == ".git"
                || name_str == "target"
            {
                continue;
            }
            search_in_dir(&path, pattern, results)?;
        } else if path.is_file() {
            if let Some(ext) = path.extension() {
                let ext_str = ext.to_string_lossy();
                // Only search text files
                if matches!(
                    ext_str.as_ref(),
                    "rs" | "ts" | "tsx"
                        | "js"
                        | "jsx"
                        | "json"
                        | "css"
                        | "html"
                        | "md"
                        | "toml"
                        | "yaml"
                        | "yml"
                        | "py"
                        | "sh"
                        | "bat"
                        | "ps1"
                        | "txt"
                        | "vue"
                        | "svelte"
                ) {
                    if let Ok(mut file) = fs::File::open(&path) {
                        let mut contents = String::new();
                        if file.read_to_string(&mut contents).is_ok() {
                            if contents.contains(pattern) {
                                results.push(path.to_string_lossy().to_string());
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(())
}

/// Get machine ID (used for Stronghold password derivation)
#[tauri::command]
pub fn get_machine_id() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        // Use Windows SID or fallback to hostname + username hash
        let hostname = std::env::var("COMPUTERNAME").unwrap_or_else(|_| "unknown".to_string());
        let username = std::env::var("USERNAME").unwrap_or_else(|_| "unknown".to_string());
        let combined = format!("{}-{}", hostname, username);
        // Simple hash for derivation — not cryptographically secure, just for vault key
        let hash = format!("{:x}", combined.len() as u64);
        Ok(format!("vt-{}-{}", hostname, hash))
    }
    #[cfg(not(target_os = "windows"))]
    {
        let hostname = std::env::var("HOSTNAME").unwrap_or_else(|_| "unknown".to_string());
        Ok(format!("vt-{}", hostname))
    }
}

/// Write to a specific PTY session (used by AI tool)
#[tauri::command]
pub fn write_pty(id: String, data: Vec<u8>, pty_manager: State<'_, PtyManager>) -> Result<(), String> {
    pty_manager.write_pty(&id, data)
}

/// Resize a PTY session
#[tauri::command]
pub fn resize_pty(
    id: String,
    cols: u16,
    rows: u16,
    pty_manager: State<'_, PtyManager>,
) -> Result<(), String> {
    pty_manager.resize_pty(&id, cols, rows)
}

/// Kill a PTY session
#[tauri::command]
pub fn kill_pty(id: String, pty_manager: State<'_, PtyManager>) -> Result<(), String> {
    pty_manager.kill_pty(&id)
}

/// List all PTY sessions
#[tauri::command]
pub fn list_pty_sessions(pty_manager: State<'_, PtyManager>) -> Vec<crate::pty_manager::PtyInfo> {
    pty_manager.list_pty_sessions()
}

/// Get terminal output (for AI tool)
#[tauri::command]
pub fn read_terminal_output(
    id: String,
    lines: usize,
    pty_manager: State<'_, PtyManager>,
) -> Result<String, String> {
    pty_manager.get_terminal_output(&id, lines)
}
