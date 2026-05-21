import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Columns, Monitor, MessageSquare, Settings, Search, Layers } from 'lucide-react';
import { useTerminalStore } from '../../stores/terminalStore';
import { useLayoutStore } from '../../stores/layoutStore';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { addPane, panes, setActive } = useTerminalStore();
  const { toggleSidebar, toggleBrowser, toggleAIPanel, toggleSwarm } = useLayoutStore();

  const commands: CommandItem[] = [
    { id: 'new-terminal', label: 'New Terminal', shortcut: 'Ctrl+T', icon: <Terminal size={13} />, action: () => { addPane(); onClose(); } },
    { id: 'toggle-sidebar', label: 'Toggle Sidebar', shortcut: 'Ctrl+B', icon: <Columns size={13} />, action: () => { toggleSidebar(); onClose(); } },
    { id: 'toggle-browser', label: 'Toggle Browser', shortcut: 'Ctrl+Shift+B', icon: <Monitor size={13} />, action: () => { toggleBrowser(); onClose(); } },
    { id: 'toggle-ai', label: 'Toggle AI Panel', shortcut: 'Ctrl+J', icon: <MessageSquare size={13} />, action: () => { toggleAIPanel(); onClose(); } },
    { id: 'toggle-swarm', label: 'Toggle Swarm Mode', shortcut: 'Ctrl+Shift+S', icon: <Layers size={13} />, action: () => { toggleSwarm(); onClose(); } },
    { id: 'settings', label: 'Open Settings', shortcut: 'Ctrl+,', icon: <Settings size={13} />, action: () => { onClose(); } },
  ];

  panes.forEach((pane, i) => {
    commands.push({
      id: `focus-terminal-${i + 1}`,
      label: `Focus ${pane.name}`,
      shortcut: `Ctrl+${i + 1}`,
      icon: <Terminal size={13} />,
      action: () => { setActive(pane.id); onClose(); },
    });
  });

  const filtered = commands.filter((cmd) => cmd.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => { if (isOpen && inputRef.current) inputRef.current.focus(); }, [isOpen]);
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen) onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {!isOpen ? null : (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
        >
          {/* BACKDROP */}
          <div className="absolute inset-0 bg-black/60" />

          {/* PALETTE */}
          <motion.div
            className="relative w-[480px] max-h-[380px] rounded-xl overflow-hidden"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{
              background: 'rgba(20,20,20,0.95)',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.8), 0 0 1px rgba(255,255,255,0.1)',
              backdropFilter: 'blur(24px)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* SEARCH INPUT */}
            <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Search size={14} className="text-text-2 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type command..."
                className="flex-1 bg-transparent text-text-0 outline-none placeholder:text-text-3"
                style={{ fontSize: '13px', fontFamily: 'Inter, sans-serif' }}
              />
            </div>

            {/* COMMAND LIST */}
            <div className="overflow-y-auto max-h-[300px] py-1.5">
              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-center text-text-2" style={{ fontSize: '12px' }}>
                  No commands found
                </div>
              ) : (
                filtered.map((cmd) => (
                  <motion.button
                    key={cmd.id}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.1 }}
                    onClick={cmd.action}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-left transition-colors"
                    style={{
                      color: '#a0a0a0',
                      fontSize: '12px',
                      borderRadius: '4px',
                      margin: '0 4px',
                    }}
                    whileHover={{ background: 'rgba(124,58,237,0.1)', color: '#c0c0c0' }}
                  >
                    <span className="text-text-2 shrink-0">{cmd.icon}</span>
                    <span className="flex-1">{cmd.label}</span>
                    {cmd.shortcut && (
                      <span
                        className="shrink-0 px-1.5 py-0.5 rounded"
                        style={{
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          fontSize: '10px',
                          color: '#606060',
                          fontFamily: 'JetBrains Mono, monospace',
                        }}
                      >
                        {cmd.shortcut}
                      </span>
                    )}
                  </motion.button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
