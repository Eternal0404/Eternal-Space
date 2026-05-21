import { useState } from 'react';
import { Zap, X } from 'lucide-react';
import { useSwarmStore } from '../../stores/swarmStore';

interface SwarmSetupModalProps {
  onClose: () => void;
}

export function SwarmSetupModal({ onClose }: SwarmSetupModalProps) {
  const [objective, setObjective] = useState('');
  const [count, setCount] = useState(3);
  const startSwarm = useSwarmStore((s) => s.startSwarm);

  const handleLaunch = () => {
    if (!objective.trim()) return;
    startSwarm(objective.trim(), count);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-[500px] glass-strong rounded shadow-modal animate-scale-in overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-0">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-accent-amber" />
            <h2 className="text-heading font-semibold text-text-0">Configure Swarm</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-bg-3 text-text-2 hover:text-text-0 transition-colors">
            <X size={14} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-ui text-text-0 font-medium mb-1.5 block">Objective</label>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g., Build a full-stack todo app with React, Express, and SQLite"
              className="w-full h-20 px-3 py-2 bg-bg-0 border border-border-0 rounded text-ui text-text-0 outline-none focus:border-accent-violet/50 placeholder:text-text-3 resize-none transition-colors"
            />
          </div>

          <div>
            <label className="text-ui text-text-0 font-medium mb-1.5 block">Number of agents</label>
            <div className="flex gap-1.5">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  className={`w-8 h-8 rounded text-ui font-semibold transition-all ${
                    count === n
                      ? 'bg-accent-violet text-white'
                      : 'bg-bg-2 border border-border-0 text-text-1 hover:text-text-0 hover:border-border-1'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-ui text-text-0 font-medium mb-1.5 block">Suggested roles</label>
            <div className="flex flex-wrap gap-1.5">
              {['Frontend', 'Backend', 'Database', 'Testing'].slice(0, count).map((role) => (
                <span key={role} className="px-2 py-0.5 bg-bg-2 border border-border-0 rounded text-[11px] text-text-1">
                  {role}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={handleLaunch}
            disabled={!objective.trim()}
            className={`w-full py-2 rounded text-ui font-semibold flex items-center justify-center gap-2 transition-all ${
              objective.trim()
                ? 'bg-accent-amber text-bg-0 hover:bg-accent-amber/80'
                : 'bg-bg-3 text-text-3 cursor-not-allowed'
            }`}
          >
            <Zap size={14} />
            Launch Swarm
          </button>
        </div>
      </div>
    </div>
  );
}
