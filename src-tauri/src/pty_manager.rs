use portable_pty::{NativePtySystem, PtySystem, MasterPty, PtySize, Child};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};
use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};

/// Represents a single PTY session (terminal instance)
pub struct PtySession {
    pub id: String,
    pub child: Box<dyn Child>,
    pub cols: u16,
    pub rows: u16,
    /// Writer handle for sending input to PTY
    pub writer: Arc<Mutex<Box<dyn Write + Send>>>,
    /// Buffer to accumulate output for AI read_terminal_output tool
    pub output_buffer: Arc<Mutex<String>>,
}

// PtySession is not Send due to MasterPty/Child trait objects,
// so we wrap it in Arc<Mutex<>> at the manager level.
unsafe impl Send for PtySession {}

/// Thread-safe PTY manager holding all active sessions
#[derive(Clone)]
pub struct PtyManager {
    pub sessions: Arc<Mutex<HashMap<String, Arc<Mutex<PtySession>>>>>,
}

impl PtyManager {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    /// Detect the default shell for the current OS
    pub fn default_shell() -> String {
        if cfg!(target_os = "windows") {
            // Try PowerShell first, fall back to cmd
            "powershell.exe".to_string()
        } else {
            std::env::var("SHELL").unwrap_or_else(|_| "/bin/bash".to_string())
        }
    }

    /// Spawn a new PTY session
    pub fn spawn_pty(
        &self,
        id: String,
        shell: String,
        cwd: String,
        app_handle: AppHandle,
    ) -> Result<(), String> {
        let pty = NativePtySystem::default()
            .openpty(portable_pty::PtySize {
                rows: 24,
                cols: 80,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("Failed to open PTY: {}", e))?;

        let mut cmd = portable_pty::CommandBuilder::new(&shell);
        cmd.cwd(&cwd);

        let mut child = pty.slave
            .spawn_command(cmd)
            .map_err(|e| format!("Failed to spawn shell: {}", e))?;

        let mut reader = pty.master
            .try_clone_reader()
            .map_err(|e| format!("Failed to clone PTY reader: {}", e))?;

        let writer = pty.master
            .take_writer()
            .map_err(|e| format!("Failed to get PTY writer: {}", e))?;

        let output_buffer: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
        let output_buffer_clone = output_buffer.clone();
        let event_id = format!("pty-data-{}", id);
        let app_clone = app_handle.clone();
        let session_id = id.clone();

        // Background thread to read PTY output and emit events
        std::thread::spawn(move || {
            let mut buf = [0u8; 4096]; // Max 4KB per event to avoid UI jitter
            loop {
                match reader.read(&mut buf) {
                    Ok(0) => break, // EOF
                    Ok(n) => {
                        let chunk = &buf[..n];
                        // Update output buffer
                        if let Ok(mut out) = output_buffer_clone.lock() {
                            out.push_str(&String::from_utf8_lossy(chunk));
                            // Trim buffer to prevent unbounded growth (keep last 50KB)
                            if out.len() > 50_000 {
                                let start = out.len() - 50_000;
                                *out = out[start..].to_string();
                            }
                        }
                        // Emit base64-encoded chunk to frontend
                        let encoded = BASE64.encode(chunk);
                        let _ = app_clone.emit(&event_id, encoded);
                    }
                    Err(_) => break,
                }
            }
        });

        let session = PtySession {
            id: id.clone(),
            child,
            cols: 80,
            rows: 24,
            writer: Arc::new(Mutex::new(writer)),
            output_buffer,
        };

        let mut sessions = self.sessions.lock().map_err(|e| e.to_string())?;
        sessions.insert(id, Arc::new(Mutex::new(session)));

        Ok(())
    }

    /// Write data to a PTY session
    pub fn write_pty(&self, id: &str, data: Vec<u8>) -> Result<(), String> {
        let sessions = self.sessions.lock().map_err(|e| e.to_string())?;
        let session = sessions
            .get(id)
            .ok_or_else(|| format!("Session {} not found", id))?;
        let session = session.lock().map_err(|e| e.to_string())?;
        let mut writer = session.writer.lock().map_err(|e| e.to_string())?;
        writer
            .write_all(&data)
            .map_err(|e| format!("Failed to write to PTY: {}", e))?;
        Ok(())
    }

    /// Resize a PTY session (updates tracked dimensions)
    pub fn resize_pty(&self, id: &str, cols: u16, rows: u16) -> Result<(), String> {
        let sessions = self.sessions.lock().map_err(|e| e.to_string())?;
        let session = sessions
            .get(id)
            .ok_or_else(|| format!("Session {} not found", id))?;
        let mut session = session.lock().map_err(|e| e.to_string())?;
        session.cols = cols;
        session.rows = rows;
        // Note: portable-pty 0.8 doesn't expose resize after creation
        // The terminal emulator handles visual resizing independently
        Ok(())
    }

    /// Kill a PTY session
    pub fn kill_pty(&self, id: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock().map_err(|e| e.to_string())?;
        if let Some(session) = sessions.remove(id) {
            let mut session = session.lock().map_err(|e| e.to_string())?;
            let _ = session.child.kill();
        }
        Ok(())
    }

    /// List all PTY sessions
    pub fn list_pty_sessions(&self) -> Vec<PtyInfo> {
        let sessions = match self.sessions.lock() {
            Ok(s) => s,
            Err(_) => return vec![],
        };
        sessions
            .iter()
            .map(|(id, session)| {
                let mut session = session.lock().unwrap();
                PtyInfo {
                    id: id.clone(),
                    alive: session.child.try_wait().map(|s| s.is_none()).unwrap_or(false),
                }
            })
            .collect()
    }

    /// Get the last N lines of output from a terminal
    pub fn get_terminal_output(&self, id: &str, lines: usize) -> Result<String, String> {
        let sessions = self.sessions.lock().map_err(|e| e.to_string())?;
        let session = sessions
            .get(id)
            .ok_or_else(|| format!("Session {} not found", id))?;
        let session = session.lock().map_err(|e| e.to_string())?;
        let output = session.output_buffer.lock().map_err(|e| e.to_string())?;
        let all_lines: Vec<&str> = output.lines().collect();
        let start = all_lines.len().saturating_sub(lines);
        Ok(all_lines[start..].join("\n"))
    }
}

/// Info about a PTY session for listing
#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct PtyInfo {
    pub id: String,
    pub alive: bool,
}
