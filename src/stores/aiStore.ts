import { create } from 'zustand';
import type { Message, ProviderConfig } from '../types';

interface AIStore {
  messages: Message[];
  isStreaming: boolean;
  provider: string;
  model: string;
  providers: Record<string, ProviderConfig>;
  tokenCount: number;
  addMessage: (msg: Message) => void;
  updateStreamingMessage: (id: string, delta: string) => void;
  setStreamingDone: (id: string, toolCalls?: Message['toolCalls']) => void;
  setProvider: (provider: string) => void;
  setModel: (model: string) => void;
  clearMessages: () => void;
  setIsStreaming: (streaming: boolean) => void;
  updateTokenCount: (count: number) => void;
  setProviderConfig: (provider: string, config: ProviderConfig) => void;
}

const DEFAULT_PROVIDERS: Record<string, ProviderConfig> = {
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'o3-mini'],
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com',
    apiKey: '',
    models: ['gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-1.5-pro'],
  },
  minimax: {
    baseUrl: 'https://api.minimax.chat/v1',
    apiKey: '',
    models: ['MiniMax-M1', 'MiniMax-Text-01', 'abab6.5-chat'],
  },
  anthropic: {
    baseUrl: 'https://api.anthropic.com',
    apiKey: '',
    models: [
      'claude-sonnet-4-20250514',
      'claude-opus-4',
      'claude-haiku-4-5-20251001',
    ],
  },
  custom: {
    baseUrl: '',
    apiKey: '',
    models: [],
  },
};

export const useAIStore = create<AIStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  provider: 'openai',
  model: 'gpt-4o',
  providers: DEFAULT_PROVIDERS,
  tokenCount: 0,

  addMessage: (msg) => {
    set({ messages: [...get().messages, msg] });
  },

  updateStreamingMessage: (id, delta) => {
    const msgs = get().messages;
    const lastIdx = msgs.length - 1;
    if (lastIdx >= 0 && msgs[lastIdx].id === id) {
      msgs[lastIdx].content += delta;
      set({ messages: [...msgs] });
    }
  },

  setStreamingDone: (id, toolCalls) => {
    set({
      messages: get().messages.map((m) =>
        m.id === id
          ? { ...m, isStreaming: false, toolCalls: toolCalls || m.toolCalls }
          : m,
      ),
      isStreaming: false,
    });
  },

  setProvider: (provider) => {
    const providers = get().providers;
    const config = providers[provider];
    const model = config?.models?.[0] || '';
    set({ provider, model });
  },

  setModel: (model) => set({ model }),

  clearMessages: () => set({ messages: [], tokenCount: 0 }),

  setIsStreaming: (streaming) => set({ isStreaming: streaming }),

  updateTokenCount: (count) => set({ tokenCount: count }),

  setProviderConfig: (provider, config) => {
    set({
      providers: { ...get().providers, [provider]: config },
    });
  },
}));
