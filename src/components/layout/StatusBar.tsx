import { useAIStore } from '../../stores/aiStore';
import { useTerminalStore } from '../../stores/terminalStore';
import { useBrowserStore } from '../../stores/browserStore';
import { useSwarmStore } from '../../stores/swarmStore';
import { useState, useEffect } from 'react';

export function StatusBar() {
  const { provider, model, tokenCount } = useAIStore();
  const { panes } = useTerminalStore();
  const { url } = useBrowserStore();
  const swarmActive = useSwarmStore((s) => s.isActive);
  const swarmAgents = useSwarmStore((s) => s.agents.length);
  const [detectedPort, _setDetectedPort] = useState<string | null>(null);

  useEffect(() => {}, []);

  return (
    <div
      className="flex items-center gap-3 px-3 flex-shrink-0 text-[10px]"
      style={{
        height: 'var(--statusbar-h)',
        background: 'var(--accent-violet)',
        color: 'rgba(255,255,255,0.85)',
      }}
    >
      <span className="flex items-center gap-1 opacity-80">
        <span className="w-1 h-1 rounded-full bg-current" />
        {provider}:{model}
      </span>
      {tokenCount > 0 && <span className="opacity-80">~{tokenCount} tokens</span>}
      <span className="opacity-80">{panes.length} terminal{panes.length !== 1 ? 's' : ''}</span>
      {swarmActive && (
        <span className="flex items-center gap-1 font-medium">
          <span className="w-1 h-1 rounded-full bg-accent-amber animate-pulse-slow" />
          Swarm: {swarmAgents} agent{swarmAgents !== 1 ? 's' : ''}
        </span>
      )}
      <div className="flex-1" />
      {detectedPort && (
        <button
          onClick={() => useBrowserStore.getState().navigate(`http://localhost:${detectedPort}`)}
          className="flex items-center gap-1 bg-white/15 px-1.5 py-0.5 rounded hover:bg-white/25 transition-colors"
        >
          <span className="w-1 h-1 rounded-full bg-accent-green animate-pulse-slow" />
          localhost:{detectedPort}
        </button>
      )}
      {url && (
        <span className="truncate max-w-[200px] opacity-70 font-mono">
          {url}
        </span>
      )}
    </div>
  );
}
