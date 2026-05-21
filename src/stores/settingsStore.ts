import { create } from 'zustand';

interface SettingsStore {
  shell: string;
  terminalFontSize: number;
  scrollbackLines: number;
  compactMode: boolean;
  accentColor: string;
  keybindings: Record<string, string>;
  setShell: (shell: string) => void;
  setTerminalFontSize: (size: number) => void;
  setScrollbackLines: (lines: number) => void;
  setCompactMode: (compact: boolean) => void;
  setAccentColor: (color: string) => void;
  setKeybinding: (action: string, shortcut: string) => void;
  resetSettings: () => void;
}

const DEFAULT_KEYBINDINGS: Record<string, string> = {
  'newTerminal': 'Ctrl+T',
  'closeTerminal': 'Ctrl+W',
  'toggleSidebar': 'Ctrl+B',
  'toggleBrowser': 'Ctrl+Shift+B',
  'toggleAIPanel': 'Ctrl+J',
  'commandPalette': 'Ctrl+K',
  'settings': 'Ctrl+,',
  'toggleInspector': 'Ctrl+Shift+I',
};

export const useSettingsStore = create<SettingsStore>((set) => ({
  shell: 'powershell.exe',
  terminalFontSize: 12,
  scrollbackLines: 5000,
  compactMode: false,
  accentColor: '#7C3AED',
  keybindings: DEFAULT_KEYBINDINGS,

  setShell: (shell) => set({ shell }),
  setTerminalFontSize: (size) => set({ terminalFontSize: size }),
  setScrollbackLines: (lines) => set({ scrollbackLines: lines }),
  setCompactMode: (compact) => set({ compactMode: compact }),
  setAccentColor: (color) => set({ accentColor: color }),
  setKeybinding: (action, shortcut) =>
    set((s) => ({
      keybindings: { ...s.keybindings, [action]: shortcut },
    })),

  resetSettings: () =>
    set({
      shell: 'powershell.exe',
      terminalFontSize: 12,
      scrollbackLines: 5000,
      compactMode: false,
      accentColor: '#7C3AED',
      keybindings: DEFAULT_KEYBINDINGS,
    }),
}));
