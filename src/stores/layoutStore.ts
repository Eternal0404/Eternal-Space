import { create } from 'zustand';

interface LayoutStore {
  sidebarVisible: boolean;
  browserVisible: boolean;
  aiPanelVisible: boolean;
  swarmVisible: boolean;
  aiPanelPosition: 'right' | 'bottom';
  sidebarWidth: number;
  browserWidth: number;
  aiPanelHeight: number;
  swarmPanelHeight: number;
  terminalRows: number;
  terminalCols: number;
  toggleSidebar: () => void;
  toggleBrowser: () => void;
  toggleAIPanel: () => void;
  toggleSwarm: () => void;
  setAIPanelPosition: (pos: 'right' | 'bottom') => void;
  setSidebarWidth: (width: number) => void;
  setBrowserWidth: (width: number) => void;
  setTerminalGrid: (rows: number, cols: number) => void;
  resetLayout: () => void;
}

export const useLayoutStore = create<LayoutStore>((set) => ({
  sidebarVisible: true,
  browserVisible: true,
  aiPanelVisible: true,
  swarmVisible: false,
  aiPanelPosition: 'bottom',
  sidebarWidth: 250,
  browserWidth: 560,
  aiPanelHeight: 300,
  swarmPanelHeight: 200,
  terminalRows: 1,
  terminalCols: 1,

  toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible })),
  toggleBrowser: () => set((s) => ({ browserVisible: !s.browserVisible })),
  toggleAIPanel: () => set((s) => ({ aiPanelVisible: !s.aiPanelVisible })),
  toggleSwarm: () => set((s) => ({ swarmVisible: !s.swarmVisible })),
  setAIPanelPosition: (pos) => set({ aiPanelPosition: pos }),
  setSidebarWidth: (width) => set({ sidebarWidth: width }),
  setBrowserWidth: (width) => set({ browserWidth: width }),
  setTerminalGrid: (rows, cols) => set({ terminalRows: rows, terminalCols: cols }),

  resetLayout: () => set({
    sidebarVisible: true, browserVisible: true, aiPanelVisible: true, swarmVisible: false,
    aiPanelPosition: 'bottom', sidebarWidth: 250, browserWidth: 560, aiPanelHeight: 300, swarmPanelHeight: 200,
    terminalRows: 1, terminalCols: 1,
  }),
}));
