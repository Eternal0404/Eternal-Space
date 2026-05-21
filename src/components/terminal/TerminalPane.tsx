import { useEffect, useRef, useCallback, memo, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { SearchAddon } from 'xterm-addon-search';
import { Maximize2, Minimize2, X } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { spawnPty, writePty, resizePty, killPty, listenPtyData } from '../../lib/pty/session';

const XTERM_THEME = {
  background: '#000000',
  foreground: '#d4d4d4',
  cursor: '#7c3aed',
  cursorAccent: '#000000',
  selectionBackground: 'rgba(124, 58, 237, 0.3)',
  black: '#1e1e1e',
  red: '#f44747',
  green: '#4ec9b0',
  yellow: '#dcdcaa',
  blue: '#569cd6',
  magenta: '#c678dd',
  cyan: '#4fc1ff',
  white: '#d4d4d4',
  brightBlack: '#555555',
  brightRed: '#f44747',
  brightGreen: '#4ec9b0',
  brightYellow: '#dcdcaa',
  brightBlue: '#569cd6',
  brightMagenta: '#c678dd',
  brightCyan: '#4fc1ff',
  brightWhite: '#ffffff',
};

const PANE_COLORS: Record<string, { border: string; glow: string; text: string }> = {
  '#7C3AED': { border: '#7c3aed', glow: 'rgba(124,58,237,0.15)', text: '#8b5cf6' },
  '#06B6D4': { border: '#06b6d4', glow: 'rgba(6,182,212,0.15)', text: '#22d3ee' },
  '#10B981': { border: '#10b981', glow: 'rgba(16,185,129,0.15)', text: '#34d399' },
  '#F59E0B': { border: '#f59e0b', glow: 'rgba(245,158,11,0.15)', text: '#fbbf24' },
  '#F43F5E': { border: '#f43f5e', glow: 'rgba(244,63,94,0.15)', text: '#fb7185' },
  '#6366F1': { border: '#6366f1', glow: 'rgba(99,102,241,0.15)', text: '#818cf8' },
  '#F97316': { border: '#f97316', glow: 'rgba(249,115,22,0.15)', text: '#fb923c' },
};

interface TerminalPaneProps {
  id: string;
  name: string;
  color: string;
  isActive: boolean;
  isMaximized: boolean;
  workspace: string;
  onActivate: () => void;
  onClose: () => void;
  onRename: (name: string) => void;
  onToggleMaximize: () => void;
}

export const TerminalPane = memo(({
  id,
  name,
  color,
  isActive,
  isMaximized,
  workspace,
  onActivate,
  onClose,
  onRename,
  onToggleMaximize,
}: TerminalPaneProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const unlistenRef = useRef<(() => void) | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const resizeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const shell = useSettingsStore((s) => s.shell);
  const fontSize = useSettingsStore((s) => s.terminalFontSize);

  const paneColor = PANE_COLORS[color] || PANE_COLORS['#7C3AED'];

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleRename = () => {
    if (editName.trim()) onRename(editName.trim());
    setIsEditing(false);
  };

  const initTerminal = useCallback(() => {
    if (!containerRef.current) return;

    const term = new Terminal({
      fontFamily: "'JetBrains Mono', 'Consolas', 'Monaco', monospace",
      fontSize,
      theme: XTERM_THEME,
      cursorBlink: true,
      scrollback: 5000,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddon = new SearchAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.loadAddon(searchAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    spawnPty(id, shell, workspace).catch((err) => {
      term.writeln(`\x1b[31mFailed to spawn shell: ${err}\x1b[0m`);
    });

    listenPtyData(id, (data) => {
      terminalRef.current?.write(data);
    }).then((unlisten) => {
      unlistenRef.current = unlisten;
    });

    term.onData((data) => {
      writePty(id, data).catch(() => {});
    });

    resizeObserverRef.current = new ResizeObserver(() => {
      if (resizeTimeoutRef.current) clearTimeout(resizeTimeoutRef.current);
      resizeTimeoutRef.current = setTimeout(() => {
        try {
          fitAddon.fit();
          const dims = fitAddon.proposeDimensions();
          if (dims) {
            resizePty(id, dims.cols, dims.rows).catch(() => {});
          }
        } catch {}
      }, 50);
    });
    resizeObserverRef.current.observe(containerRef.current);

    if (isActive) {
      term.focus();
    }
  }, [id, shell, workspace, fontSize, isActive]);

  useEffect(() => {
    initTerminal();
    return () => {
      if (unlistenRef.current) unlistenRef.current();
      if (resizeObserverRef.current) resizeObserverRef.current.disconnect();
      if (resizeTimeoutRef.current) clearTimeout(resizeTimeoutRef.current);
      if (terminalRef.current) terminalRef.current.dispose();
      killPty(id).catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (isActive && terminalRef.current) {
      terminalRef.current.focus();
    }
  }, [isActive]);

  useEffect(() => {
    if (fitAddonRef.current) {
      setTimeout(() => fitAddonRef.current?.fit(), 50);
    }
  }, [isMaximized]);

  return (
    <div
      onClick={onActivate}
      className="flex flex-col h-full bg-bg-0 overflow-hidden relative"
      style={{
        boxShadow: isActive ? `inset 0 0 0 1px ${paneColor.border}33` : 'none',
        transition: 'box-shadow 0.15s ease',
      }}
    >
      {/* PANE HEADER */}
      <div
        className="flex items-center justify-between px-3 shrink-0 group"
        style={{
          height: 'var(--pane-header-h)',
          background: isActive
            ? `linear-gradient(90deg, ${paneColor.glow}, transparent)`
            : 'rgba(8,8,8,0.6)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          borderLeft: `2px solid ${isActive ? paneColor.border : 'transparent'}`,
          transition: 'all 0.15s ease',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="shrink-0"
            style={{
              width: 6, height: 6,
              borderRadius: '50%',
              background: paneColor.border,
              boxShadow: isActive ? `0 0 6px ${paneColor.border}` : 'none',
            }}
          />
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename();
                if (e.key === 'Escape') { setEditName(name); setIsEditing(false); }
              }}
              className="flex-1 bg-transparent text-text-0 text-ui font-mono outline-none"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span
              className="text-ui font-medium truncate cursor-pointer"
              style={{ color: isActive ? paneColor.text : '#606060' }}
              onDoubleClick={(e) => { e.stopPropagation(); setIsEditing(true); setEditName(name); }}
            >
              {name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleMaximize(); }}
            className="btn btn-ghost p-1"
            title={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 size={10} className="text-text-2" /> : <Maximize2 size={10} className="text-text-2" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="btn btn-ghost p-1 hover:text-rose"
            title="Close"
          >
            <X size={10} className="text-text-2" />
          </button>
        </div>
      </div>

      {/* TERMINAL BODY */}
      <div ref={containerRef} className="flex-1 min-h-0 bg-bg-0" />
    </div>
  );
}, (prev, next) =>
  prev.id === next.id &&
  prev.name === next.name &&
  prev.color === next.color &&
  prev.isActive === next.isActive &&
  prev.isMaximized === next.isMaximized &&
  prev.workspace === next.workspace,
);
