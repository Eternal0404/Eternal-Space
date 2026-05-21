import { create } from 'zustand';
import type { ElementInfo } from '../types';

interface BrowserStore {
  url: string;
  isInspectorMode: boolean;
  selectedElement: ElementInfo | null;
  history: string[];
  historyIndex: number;
  navigate: (url: string) => void;
  goBack: () => void;
  goForward: () => void;
  refresh: () => void;
  setInspectorMode: (on: boolean) => void;
  setSelectedElement: (el: ElementInfo | null) => void;
}

export const useBrowserStore = create<BrowserStore>((set, get) => ({
  url: '',
  isInspectorMode: false,
  selectedElement: null,
  history: [],
  historyIndex: -1,

  navigate: (url) => {
    const { history, historyIndex } = get();
    const newHistory = [...history.slice(0, historyIndex + 1), url];
    set({
      url,
      history: newHistory,
      historyIndex: newHistory.length - 1,
    });
  },

  goBack: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      set({ url: history[newIndex], historyIndex: newIndex });
    }
  },

  goForward: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      set({ url: history[newIndex], historyIndex: newIndex });
    }
  },

  refresh: () => {
    // Trigger reload via event
    window.dispatchEvent(new CustomEvent('browser-refresh'));
  },

  setInspectorMode: (on) => set({ isInspectorMode: on }),

  setSelectedElement: (el) => set({ selectedElement: el }),
}));
