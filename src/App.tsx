import { Zap, Plus, Settings as SettingsIcon, PanelLeft, Layers, FolderOpen, Globe, Command, Sparkles } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Allotment } from 'allotment';
import 'allotment/dist/style.css';
import { useTerminalStore } from './stores/terminalStore';
import { useLayoutStore } from './stores/layoutStore';
import { useBrowserStore } from './stores/browserStore';
import { useSwarmStore } from './stores/swarmStore';
import { useAIStore } from './stores/aiStore';
import { TerminalGrid } from './components/terminal/TerminalGrid';
import { BrowserPanel } from './components/layout/BrowserPanel';
import { ChatPanel } from './components/ai/ChatPanel';
import { ModelSelector } from './components/ai/ModelSelector';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { CommandPalette } from './components/common/CommandPalette';
import { SettingsModal } from './components/common/SettingsModal';
import { WelcomeScreen } from './components/common/WelcomeScreen';
import { SwarmPanel } from './components/swarm/SwarmPanel';

export default function App() {
  const { sidebarVisible, browserVisible, aiPanelVisible, swarmVisible, sidebarWidth, aiPanelHeight, toggleSidebar, toggleBrowser, toggleAIPanel, toggleSwarm } = useLayoutStore();
  const { addPane, panes, setActive, workspace } = useTerminalStore();
  const { setInspectorMode } = useBrowserStore();
  const swarmActive = useSwarmStore((s) => s.isActive);
  const { isStreaming, provider, model } = useAIStore();

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (panes.length === 0 && !swarmActive) {
      addPane();
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === 'k') { e.preventDefault(); setCommandPaletteOpen((p) => !p); }
      else if (ctrl && e.key === ',') { e.preventDefault(); setSettingsOpen((p) => !p); }
      else if (ctrl && e.key === 't') { e.preventDefault(); addPane(); }
      else if (ctrl && e.key === 'w') { e.preventDefault(); const { activePane, removePane } = useTerminalStore.getState(); if (activePane) removePane(activePane); }
      else if (ctrl && !e.shiftKey && e.key === 'b') { e.preventDefault(); toggleSidebar(); }
      else if (ctrl && e.shiftKey && e.key === 'B') { e.preventDefault(); toggleBrowser(); }
      else if (ctrl && e.key === 'j') { e.preventDefault(); toggleAIPanel(); }
      else if (ctrl && e.shiftKey && e.key === 'I') { e.preventDefault(); setInspectorMode(!useBrowserStore.getState().isInspectorMode); }
      else if (ctrl && e.shiftKey && e.key === 'S') { e.preventDefault(); toggleSwarm(); }
      else if (e.key === 'Escape') { setCommandPaletteOpen(false); setSettingsOpen(false); }
      else if (ctrl && e.key >= '1' && e.key <= '9') { e.preventDefault(); const idx = parseInt(e.key) - 1; const { panes } = useTerminalStore.getState(); if (panes[idx]) setActive(panes[idx].id); }
    },
    [addPane, toggleSidebar, toggleBrowser, toggleAIPanel, toggleSwarm, setInspectorMode, setActive],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const showWelcome = panes.length === 0 && !swarmActive;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg-0 relative">

      {/* AMBIENT BACKGROUND GRADIENTS */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-cyan/4 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-0 w-48 h-48 bg-indigo/3 rounded-full blur-3xl" />
      </div>

      {/* TOP HEADER BAR */}
      <header
        className="flex items-center justify-between px-3 shrink-0 drag-region glass border-b border-border-0 relative z-10"
        style={{ height: 'var(--header-h)' }}
      >
        {/* LEFT */}
        <div className="flex items-center gap-2 no-drag">
          <button
            onClick={toggleSidebar}
            className="btn btn-ghost p-1.5 rounded"
            title="Toggle Sidebar"
          >
            <PanelLeft size={14} className="text-text-1" />
          </button>

          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #6366f1)', boxShadow: '0 2px 8px rgba(124,58,237,0.4)' }}
            >
              <Zap size={12} className="text-white" />
            </div>
            <span className="font-semibold text-heading text-text-0 tracking-tight">
              VibeTerminal
            </span>
          </div>

          {workspace && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded glass-subtle">
              <FolderOpen size={10} className="text-text-2" />
              <span className="text-status text-text-2 truncate max-w-32">
                {workspace.split(/[\\/]/).pop()}
              </span>
            </div>
          )}
        </div>

        {/* CENTER */}
        <div className="flex items-center gap-1 no-drag">
          <button
            onClick={() => addPane()}
            className="btn btn-ghost text-status"
            title="New Terminal (Ctrl+T)"
          >
            <Plus size={12} />
            Terminal
          </button>
          <div className="w-px h-4 bg-border-0" />
          <button
            onClick={toggleSwarm}
            className={`btn text-status transition-all ${
              swarmVisible
                ? 'btn-primary'
                : 'btn-ghost'
            }`}
            title="Toggle Swarm Mode (Ctrl+Shift+S)"
          >
            <Layers size={12} />
            Swarm
          </button>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-1 no-drag">
          <button onClick={toggleBrowser} className="btn btn-ghost text-status" title="Browser (Ctrl+Shift+B)">
            <Globe size={13} className="text-text-2" />
          </button>
          <button onClick={toggleAIPanel} className="btn btn-ghost text-status" title="AI Panel (Ctrl+J)">
            <Sparkles size={13} className="text-text-2" />
          </button>
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="btn btn-ghost text-status"
            title="Command Palette (Ctrl+K)"
          >
            <Command size={13} className="text-text-2" />
          </button>
          <button onClick={() => setSettingsOpen(true)} className="btn btn-ghost p-1.5" title="Settings (Ctrl+,)">
            <SettingsIcon size={13} className="text-text-2" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="flex flex-1 min-h-0 relative">

        {/* SIDEBAR */}
        <AnimatePresence>
          {sidebarVisible && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: sidebarWidth, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="shrink-0 overflow-hidden glass-panel border-r border-border-0 relative z-10"
              style={{ minWidth: 0 }}
            >
              <div style={{ width: sidebarWidth, height: '100%' }}>
                <LeftSidebar workspace={workspace} onFileSelect={() => {}} />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* CENTER CONTENT */}
        <div className="flex flex-col flex-1 min-h-0 min-w-0">

          {/* TERMINAL + BROWSER AREA */}
          <div className="flex-1 min-h-0">
            {showWelcome ? (
              <WelcomeScreen onNewWorkspace={() => addPane()} onOpenFolder={() => setSettingsOpen(true)} onOpenSwarm={() => toggleSwarm()} />
            ) : (
              <Allotment>
                <Allotment.Pane minSize={300}>
                  <TerminalGrid />
                </Allotment.Pane>
                {browserVisible && (
                  <Allotment.Pane minSize={280} preferredSize="40%">
                    <BrowserPanel />
                  </Allotment.Pane>
                )}
              </Allotment>
            )}
          </div>

          {/* SWARM PANEL */}
          <AnimatePresence>
            {swarmVisible && swarmActive && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 200, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="shrink-0 overflow-hidden glass-panel border-t border-border-0"
              >
                <SwarmPanel />
              </motion.div>
            )}
          </AnimatePresence>

          {/* AI PANEL */}
          <AnimatePresence>
            {aiPanelVisible && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: aiPanelHeight, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="shrink-0 glass-panel border-t border-border-0"
                style={{ minHeight: 0 }}
              >
                <div className="flex flex-col h-full">
                  <ModelSelector />
                  <ChatPanel />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

      {/* STATUS BAR */}
      <footer
        className="shrink-0 flex items-center justify-between px-3 relative z-10"
        style={{
          height: 'var(--statusbar-h)',
          background: 'linear-gradient(90deg, rgba(124,58,237,0.15), rgba(99,102,241,0.1), rgba(6,182,212,0.08))',
          borderTop: '1px solid rgba(124,58,237,0.2)',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="status-dot bg-green" style={{ width: 5, height: 5 }} />
            <span className="text-status text-text-2">
              {panes.length} terminal{panes.length !== 1 ? 's' : ''}
            </span>
          </div>
          {workspace && (
            <span className="text-status text-text-2 truncate max-w-48">
              {workspace}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isStreaming && (
            <div className="flex items-center gap-1.5">
              <div className="status-dot bg-violet" />
              <span className="text-status" style={{ color: '#7c3aed' }}>AI streaming</span>
            </div>
          )}
          <span className="text-status text-text-2">{provider}/{model}</span>
          <div className="flex items-center gap-1">
            <Zap size={8} style={{ color: '#7c3aed' }} />
            <span className="text-status" style={{ color: '#7c3aed' }}>VibeTerminal</span>
          </div>
        </div>
      </footer>

      {/* OVERLAYS */}
      <AnimatePresence>
        {commandPaletteOpen && <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {settingsOpen && <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}
