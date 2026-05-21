// Shared type definitions for VibeTerminal

export interface ElementInfo {
  tag: string;
  id: string | null;
  classes: string[];
  selector: string;
  text: string | null;
  innerHTML: string | null;
  rect: DOMRect;
  computedStyles: Record<string, string>;
  attributes: Record<string, string>;
  href: string | null;
}

export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolResult {
  tool_use_id: string;
  content: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
  isStreaming?: boolean;
  timestamp: number;
}

export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  models: string[];
}

export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  children?: FileEntry[];
}

export interface PtyInfo {
  id: string;
  alive: boolean;
}

export interface StreamChunk {
  delta: string;
  done: boolean;
  tool_calls?: ToolCall[];
}
