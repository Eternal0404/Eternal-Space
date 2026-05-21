import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

// Color palette for terminal panes
const TERMINAL_COLORS = [
  '#7C3AED', // violet
  '#06B6D4', // cyan
  '#10B981', // emerald
  '#F59E0B', // amber
  '#F43F5E', // rose
  '#6366F1', // indigo
  '#F97316', // orange
];

export interface TerminalPane {
  id: string;
  name: string;
  color: string;
  isMaximized: boolean;
  isPinned: boolean;
}

interface TerminalStore {
  panes: TerminalPane[];
  activePane: string | null;
  workspace: string;
  setWorkspace: (workspace: string) => void;
  addPane: (cwd?: string) => void;
  removePane: (id: string) => void;
  renamePane: (id: string, name: string) => void;
  setActive: (id: string) => void;
  toggleMaximize: (id: string) => void;
  togglePin: (id: string) => void;
  getColorForIndex: (index: number) => string;
}

export const useTerminalStore = create<TerminalStore>((set, get) => ({
  panes: [],
  activePane: null,
  workspace: '',

  setWorkspace: (workspace) => set({ workspace }),

  addPane: () => {
    const { panes } = get();
    const id = uuidv4();
    const newPane: TerminalPane = {
      id,
      name: `Terminal ${panes.length + 1}`,
      color: TERMINAL_COLORS[panes.length % TERMINAL_COLORS.length],
      isMaximized: false,
      isPinned: false,
    };
    set({
      panes: [...panes, newPane],
      activePane: id,
    });
  },

  removePane: (id) => {
    const { panes, activePane } = get();
    const newPanes = panes.filter((p) => p.id !== id);
    set({
      panes: newPanes,
      activePane:
        activePane === id
          ? newPanes.length > 0
            ? newPanes[newPanes.length - 1].id
            : null
          : activePane,
    });
  },

  renamePane: (id, name) => {
    set({
      panes: get().panes.map((p) => (p.id === id ? { ...p, name } : p)),
    });
  },

  setActive: (id) => set({ activePane: id }),

  toggleMaximize: (id) => {
    set({
      panes: get().panes.map((p) =>
        p.id === id ? { ...p, isMaximized: !p.isMaximized } : p,
      ),
    });
  },

  togglePin: (id) => {
    set({
      panes: get().panes.map((p) =>
        p.id === id ? { ...p, isPinned: !p.isPinned } : p,
      ),
    });
  },

  getColorForIndex: (index) => TERMINAL_COLORS[index % TERMINAL_COLORS.length],
}));
