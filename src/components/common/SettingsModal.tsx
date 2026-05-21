import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Key, Terminal, Palette, Folder, Keyboard } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useAIStore } from '../../stores/aiStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabKey = 'providers' | 'terminal' | 'appearance' | 'workspace' | 'keybindings';

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'providers', label: 'Providers', icon: <Key size={12} /> },
  { key: 'terminal', label: 'Terminal', icon: <Terminal size={12} /> },
  { key: 'appearance', label: 'Appearance', icon: <Palette size={12} /> },
  { key: 'workspace', label: 'Workspace', icon: <Folder size={12} /> },
  { key: 'keybindings', label: 'Keys', icon: <Keyboard size={12} /> },
];

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('providers');

  return (
    <AnimatePresence>
      {!isOpen ? null : (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
        >
          {/* BACKDROP */}
          <div className="absolute inset-0 bg-black/60" />

          {/* MODAL */}
          <motion.div
            className="relative w-[680px] h-[480px] rounded-xl overflow-hidden flex flex-col"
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
            {/* HEADER */}
            <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <h2 className="text-text-0" style={{ fontSize: '14px', fontWeight: 600 }}>Settings</h2>
              <motion.button
                onClick={onClose}
                className="p-1 rounded transition-colors"
                style={{ color: '#606060' }}
                whileHover={{ background: 'rgba(255,255,255,0.08)', color: '#d0d0d0' }}
              >
                <X size={14} />
              </motion.button>
            </div>

            {/* TAB BAR */}
            <div className="flex items-center gap-0.5 px-4 py-1.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.01)' }}>
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors"
                  style={{
                    fontSize: '11px',
                    color: activeTab === tab.key ? '#8b5cf6' : '#606060',
                    background: activeTab === tab.key ? 'rgba(124,58,237,0.12)' : 'transparent',
                  }}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* CONTENT */}
            <div className="flex-1 overflow-y-auto p-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                >
                  {activeTab === 'providers' && <ProvidersTab />}
                  {activeTab === 'terminal' && <TerminalTab />}
                  {activeTab === 'appearance' && <AppearanceTab />}
                  {activeTab === 'workspace' && <WorkspaceTab />}
                  {activeTab === 'keybindings' && <KeybindingsTab />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ProvidersTab() {
  const { providers, setProviderConfig } = useAIStore();
  return (
    <div className="space-y-4">
      <p className="text-text-2" style={{ fontSize: '12px' }}>Configure API keys for each provider.</p>
      {Object.entries(providers).map(([key, config]) => (
        <div key={key} className="space-y-1.5">
          <label className="text-text-0 capitalize" style={{ fontSize: '12px', fontWeight: 500 }}>{key}</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={config.baseUrl}
              onChange={(e) => setProviderConfig(key, { ...config, baseUrl: e.target.value })}
              placeholder="Base URL"
              className="input flex-1"
            />
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => setProviderConfig(key, { ...config, apiKey: e.target.value })}
              placeholder="API Key"
              className="input flex-1"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function TerminalTab() {
  const { shell, terminalFontSize, scrollbackLines, setShell, setTerminalFontSize, setScrollbackLines } = useSettingsStore();
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-text-0" style={{ fontSize: '12px', fontWeight: 500 }}>Shell</label>
        <select
          value={shell}
          onChange={(e) => setShell(e.target.value)}
          className="input w-full"
          style={{ cursor: 'pointer' }}
        >
          <option value="powershell.exe">PowerShell</option>
          <option value="cmd.exe">Command Prompt</option>
          <option value="pwsh">PowerShell 7</option>
          <option value="bash">Bash (WSL)</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="text-text-0" style={{ fontSize: '12px', fontWeight: 500 }}>
          Font Size: <span style={{ color: '#8b5cf6' }}>{terminalFontSize}px</span>
        </label>
        <input
          type="range"
          min={8}
          max={20}
          value={terminalFontSize}
          onChange={(e) => setTerminalFontSize(Number(e.target.value))}
          className="w-full"
          style={{ accentColor: '#8b5cf6' }}
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-text-0" style={{ fontSize: '12px', fontWeight: 500 }}>
          Scrollback: <span style={{ color: '#8b5cf6' }}>{scrollbackLines}</span>
        </label>
        <input
          type="range"
          min={1000}
          max={20000}
          step={1000}
          value={scrollbackLines}
          onChange={(e) => setScrollbackLines(Number(e.target.value))}
          className="w-full"
          style={{ accentColor: '#8b5cf6' }}
        />
      </div>
    </div>
  );
}

function AppearanceTab() {
  const { compactMode, accentColor, setCompactMode, setAccentColor } = useSettingsStore();
  const colors = ['#7C3AED', '#06B6D4', '#10B981', '#F59E0B', '#F43F5E', '#6366F1', '#F97316'];
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-text-0" style={{ fontSize: '12px', fontWeight: 500 }}>Accent Color</label>
        <div className="flex gap-2">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => setAccentColor(c)}
              className="w-6 h-6 rounded-full transition-all"
              style={{
                backgroundColor: c,
                transform: accentColor === c ? 'scale(1.1)' : undefined,
                boxShadow: accentColor === c ? `0 0 0 2px rgba(255,255,255,0.9), 0 0 0 4px ${c}` : undefined,
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={compactMode}
          onChange={(e) => setCompactMode(e.target.checked)}
          style={{ accentColor: '#8b5cf6' }}
        />
        <label className="text-text-0" style={{ fontSize: '12px' }}>Compact Mode</label>
      </div>
    </div>
  );
}

function WorkspaceTab() {
  return (
    <div className="flex items-center justify-center h-32">
      <p className="text-text-2" style={{ fontSize: '12px' }}>Workspace settings coming soon.</p>
    </div>
  );
}

function KeybindingsTab() {
  const { keybindings } = useSettingsStore();
  return (
    <div className="space-y-1">
      {Object.entries(keybindings).map(([action, shortcut]) => (
        <div key={action} className="flex items-center justify-between py-1.5">
          <span className="text-text-0 capitalize" style={{ fontSize: '12px' }}>
            {action.replace(/([A-Z])/g, ' $1').trim()}
          </span>
          <kbd
            className="px-2 py-0.5 rounded"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: '11px',
              color: '#a0a0a0',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            {shortcut}
          </kbd>
        </div>
      ))}
    </div>
  );
}
