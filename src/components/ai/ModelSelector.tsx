import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Sparkles } from 'lucide-react';
import { useAIStore } from '../../stores/aiStore';

const PROVIDER_LIST = [
  { key: 'openai', label: 'OpenAI' },
  { key: 'gemini', label: 'Gemini' },
  { key: 'minimax', label: 'Minimax' },
  { key: 'anthropic', label: 'Anthropic' },
  { key: 'custom', label: 'Custom' },
];

export function ModelSelector() {
  const { provider, model, providers, setProvider, setModel, tokenCount, isStreaming } = useAIStore();
  const [showProvider, setShowProvider] = useState(false);
  const [showModel, setShowModel] = useState(false);

  const currentProvider = providers[provider];
  const models = currentProvider?.models || [];

  return (
    <div
      className="shrink-0 flex items-center justify-between px-3 py-2"
      style={{
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(255,255,255,0.02)',
      }}
    >
      {/* LEFT: AI label */}
      <div className="flex items-center gap-2">
        <div
          className="w-5 h-5 rounded flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(99,102,241,0.2))', border: '1px solid rgba(124,58,237,0.3)' }}
        >
          <Sparkles size={9} style={{ color: '#8b5cf6' }} />
        </div>
        <span className="text-ui font-medium" style={{ color: '#8b5cf6' }}>AI Agent</span>
        {isStreaming && <div className="status-dot bg-violet" style={{ width: 5, height: 5 }} />}
      </div>

      {/* RIGHT: provider + model dropdowns */}
      <div className="flex items-center gap-1.5">
        {/* Provider dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowProvider(!showProvider); setShowModel(false); }}
            className="btn btn-subtle text-status flex items-center gap-1.5"
          >
            <span className="text-text-1">{PROVIDER_LIST.find((p) => p.key === provider)?.label || provider}</span>
            <ChevronDown size={9} className="text-text-2" />
          </button>
          <AnimatePresence>
            {showProvider && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-1 glass-strong rounded-lg overflow-hidden z-50"
                style={{ minWidth: 140, boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}
              >
                {PROVIDER_LIST.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => { setProvider(p.key); setShowProvider(false); }}
                    className="w-full text-left px-3 py-1.5 text-ui hover:bg-white/5 transition-colors"
                    style={{ color: p.key === provider ? '#8b5cf6' : '#a0a0a0' }}
                  >
                    {p.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Model dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowModel(!showModel); setShowProvider(false); }}
            className="btn btn-subtle text-status flex items-center gap-1.5"
          >
            <span className="text-text-1 max-w-[140px] truncate">{model || 'Select model'}</span>
            <ChevronDown size={9} className="text-text-2" />
          </button>
          <AnimatePresence>
            {showModel && models.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-1 glass-strong rounded-lg overflow-hidden z-50"
                style={{ minWidth: 180, boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}
              >
                {models.map((m) => (
                  <button
                    key={m}
                    onClick={() => { setModel(m); setShowModel(false); }}
                    className="w-full text-left px-3 py-1.5 text-ui hover:bg-white/5 transition-colors"
                    style={{ color: m === model ? '#8b5cf6' : '#a0a0a0' }}
                  >
                    {m}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Token count */}
        {tokenCount > 0 && (
          <span className="text-status text-text-2 px-1.5">
            {(tokenCount / 1000).toFixed(1)}k tokens
          </span>
        )}
      </div>
    </div>
  );
}
