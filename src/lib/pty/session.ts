// PTY session management helpers for the frontend
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { PtyInfo } from '../../types';

export async function spawnPty(
  id: string,
  shell: string,
  cwd: string,
): Promise<void> {
  await invoke('spawn_pty', { id, shell, cwd });
}

export async function writePty(
  id: string,
  data: string,
): Promise<void> {
  const encoded = new TextEncoder().encode(data);
  await invoke('write_pty', { id, data: Array.from(encoded) });
}

export async function resizePty(
  id: string,
  cols: number,
  rows: number,
): Promise<void> {
  await invoke('resize_pty', { id, cols, rows });
}

export async function killPty(id: string): Promise<void> {
  await invoke('kill_pty', { id });
}

export async function listPtySessions(): Promise<PtyInfo[]> {
  return invoke('list_pty_sessions');
}

export async function readTerminalOutput(
  id: string,
  lines: number = 50,
): Promise<string> {
  return invoke('read_terminal_output', { id, lines });
}

export function listenPtyData(
  id: string,
  callback: (data: string) => void,
): Promise<() => void> {
  return listen<string>(`pty-data-${id}`, (event: { payload: string }) => {
    // Data is base64-encoded from Rust
    const decoded = atob(event.payload);
    callback(decoded);
  });
}
