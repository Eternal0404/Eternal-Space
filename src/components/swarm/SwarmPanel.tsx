import { useSwarmStore } from '../../stores/swarmStore';
import { useLayoutStore } from '../../stores/layoutStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Plus, StopCircle } from 'lucide-react';
import { SwarmSetupModal } from './SwarmSetupModal';
import { useState } from 'react';

export function SwarmPanel() {
  const { agents, isActive, globalObjective, coordinatorMessage, tokenCount, startTime, stopSwarm } = useSwarmStore();
  const { swarmPanelHeight } = useLayoutStore();
  const [showSetup, setShowSetup] = useState(false);

  if (!isActive && !showSetup) return null;

  if (showSetup) {
    return <SwarmSetupModal onClose={() => setShowSetup(false)} />;
  }

  if (!isActive) return null;

  const elapsed = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  const coordinator = agents.find((a) => a.role === 'coordinator');
  const subAgents = agents.filter((a) => a.role !== 'coordinator');

  return (
    <motion.div
      className="flex-shrink-0 overflow-hidden"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: swarmPanelHeight, opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      style={{
        borderTop: '1px solid rgba(255,255,255,0.05)',
        background: 'linear-gradient(180deg, rgba(245,158,11,0.03) 0%, rgba(0,0,0,0) 100%)',
      }}
    >
      {/* HEADER */}
      <div
        className="flex items-center justify-between px-3"
        style={{ height: '32px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-5 h-5 rounded flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.3), rgba(249,115,22,0.2))', border: '1px solid rgba(245,158,11,0.3)' }}
          >
            <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2, repeat: Infinity }}>
              <Zap size={9} style={{ color: '#f59e0b' }} />
            </motion.div>
          </div>
          <span className="text-status font-semibold tracking-wider" style={{ fontSize: '10px', color: '#f59e0b' }}>
            SWARM
          </span>
          <div className="flex items-center gap-1">
            <motion.span
              className="rounded-full"
              style={{ width: 5, height: 5, backgroundColor: '#f59e0b' }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span className="text-status" style={{ fontSize: '10px', color: '#f59e0b' }}>Active</span>
          </div>
          {globalObjective && (
            <span className="text-status truncate max-w-[300px]" style={{ fontSize: '10px', color: '#888888' }}>
              {globalObjective}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSetup(true)}
            className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors"
            style={{ fontSize: '10px', color: '#888888', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <Plus size={9} />
            <span>Add Agent</span>
          </button>
          <button
            onClick={stopSwarm}
            className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors"
            style={{ fontSize: '10px', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)' }}
          >
            <StopCircle size={9} />
            <span>Stop</span>
          </button>
        </div>
      </div>

      {/* COORDINATOR */}
      {coordinator && (
        <div
          className="px-3 py-1.5"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-semibold" style={{ fontSize: '9px', color: '#f59e0b', letterSpacing: '0.05em' }}>
              COORDINATOR
            </span>
            <span style={{ fontSize: '9px', color: '#606060' }}>[{coordinator.status}]</span>
          </div>
          <div style={{ fontSize: '11px', color: '#a0a0a0', marginTop: '2px' }}>
            {coordinatorMessage || coordinator.currentTask}
          </div>
        </div>
      )}

      {/* AGENT CARDS */}
      <div className="flex-1 overflow-x-auto px-2 py-1.5">
        <div className="flex gap-1.5 min-w-max">
          <AnimatePresence>
            {subAgents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* STATUS BAR */}
      <div
        className="flex items-center justify-between px-3"
        style={{ borderTop: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}
      >
        <span style={{ fontSize: '9px', color: '#606060' }}>
          Tokens: {tokenCount.toLocaleString()}
        </span>
        <span style={{ fontSize: '9px', color: '#606060' }}>
          Time: {mins}:{secs.toString().padStart(2, '0')}
        </span>
        <span style={{ fontSize: '9px', color: '#606060' }}>
          {agents.length} agents
        </span>
      </div>
    </motion.div>
  );
}

function AgentCard({ agent }: { agent: { id: string; name: string; role: string; color: string; status: string; currentTask: string; completedTasks: string[] } }) {
  const statusColor =
    agent.status === 'thinking' ? '#f59e0b' :
    agent.status === 'executing' ? '#06b6d4' :
    agent.status === 'done' ? '#10b981' :
    agent.status === 'error' ? '#f43f5e' : '#606060';

  return (
    <motion.div
      className="rounded-lg overflow-hidden flex-shrink-0"
      initial={{ opacity: 0, scale: 0.9, x: -8 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9, x: -8 }}
      transition={{ duration: 0.15 }}
      style={{
        width: '180px',
        background: 'rgba(255,255,255,0.02)',
        border: `1px solid ${statusColor}20`,
        position: 'relative',
      }}
    >
      {/* TOP ACCENT LINE */}
      <div style={{ height: '2px', background: `linear-gradient(90deg, ${statusColor}, transparent)` }} />

      <div className="p-2.5">
        {/* NAME + STATUS DOT */}
        <div className="flex items-center gap-1.5 mb-1">
          <motion.span
            className="rounded-full"
            style={{ width: 5, height: 5, backgroundColor: statusColor }}
            animate={agent.status === 'thinking' || agent.status === 'executing' ? { opacity: [1, 0.3, 1] } : {}}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className="font-semibold" style={{ fontSize: '10px', color: '#d0d0d0' }}>
            {agent.name}
          </span>
        </div>

        {/* STATUS LABEL */}
        <div className="mb-1.5" style={{ fontSize: '8px', color: statusColor, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {agent.status}
        </div>

        {/* CURRENT TASK */}
        {agent.currentTask && (
          <div className="leading-relaxed line-clamp-2" style={{ fontSize: '10px', color: '#888888' }}>
            {agent.currentTask}
          </div>
        )}

        {/* COMPLETED COUNT */}
        {agent.completedTasks.length > 0 && (
          <div style={{ fontSize: '9px', color: '#10b981', marginTop: '4px' }}>
            {agent.completedTasks.length} task{agent.completedTasks.length !== 1 ? 's' : ''} done
          </div>
        )}
      </div>
    </motion.div>
  );
}
