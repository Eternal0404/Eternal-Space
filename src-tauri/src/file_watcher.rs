use notify::{RecommendedWatcher, RecursiveMode, Watcher, EventKind};
use std::path::Path;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use serde::Serialize;

/// File change event emitted to the frontend
#[derive(Serialize, Clone)]
pub struct FileChangeEvent {
    pub path: String,
    pub kind: String, // "create", "modify", "delete"
}

/// Start watching a directory for file changes
pub fn watch_directory(path: String, app_handle: AppHandle) -> Result<(), String> {
    let path = Path::new(&path);
    if !path.exists() {
        return Err(format!("Path not found: {}", path.display()));
    }

    let app_handle = Arc::new(app_handle);
    let last_event = Arc::new(std::sync::Mutex::new(Instant::now()));

    let mut watcher: RecommendedWatcher =
        notify::recommended_watcher(move |res: Result<notify::Event, notify::Error>| {
            // Debounce: ignore events within 100ms of each other
            {
                let mut last = last_event.lock().unwrap();
                if last.elapsed() < Duration::from_millis(100) {
                    return;
                }
                *last = Instant::now();
            }

            if let Ok(event) = res {
                for event_path in &event.paths {
                    let kind = match event.kind {
                        EventKind::Create(_) => "create",
                        EventKind::Modify(_) => "modify",
                        EventKind::Remove(_) => "delete",
                        _ => continue,
                    };

                    let _ = app_handle.emit(
                        "file-changed",
                        FileChangeEvent {
                            path: event_path.to_string_lossy().to_string(),
                            kind: kind.to_string(),
                        },
                    );
                }
            }
        })
        .map_err(|e| format!("Failed to create watcher: {}", e))?;

    watcher
        .watch(path, RecursiveMode::Recursive)
        .map_err(|e| format!("Failed to watch path: {}", e))?;

    // Keep the watcher alive by storing it in managed state
    // In production, you'd store this in Tauri's state system
    // For now, the watcher runs as long as the app is alive
    std::mem::forget(watcher);

    Ok(())
}
