import { motion } from 'framer-motion';
import { Zap, Terminal, FolderOpen, Layers } from 'lucide-react';

interface WelcomeScreenProps {
  onNewWorkspace: () => void;
  onOpenFolder: () => void;
  onOpenSwarm: () => void;
}

export function WelcomeScreen({ onNewWorkspace, onOpenFolder, onOpenSwarm }: WelcomeScreenProps) {
  const cards = [
    {
      icon: <Terminal size={18} />,
      color: '#7c3aed',
      glow: 'rgba(124,58,237,0.2)',
      title: 'New Workspace',
      desc: 'Start a fresh terminal session',
      shortcut: 'Ctrl+T',
      action: onNewWorkspace,
    },
    {
      icon: <Layers size={18} />,
      color: '#f59e0b',
      glow: 'rgba(245,158,11,0.2)',
      title: 'Swarm Mode',
      desc: 'Deploy parallel AI agents',
      shortcut: 'Ctrl+Shift+S',
      action: onOpenSwarm,
    },
    {
      icon: <FolderOpen size={18} />,
      color: '#06b6d4',
      glow: 'rgba(6,182,212,0.2)',
      title: 'Open Folder',
      desc: 'Configure workspace settings',
      shortcut: 'Ctrl+,',
      action: onOpenFolder,
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full gap-10 relative">

      {/* BACKGROUND DECORATION */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.04) 0%, transparent 70%)' }}
        />
      </div>

      {/* LOGO */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-4"
      >
        <motion.div
          animate={{ boxShadow: ['0 0 20px rgba(124,58,237,0.3)', '0 0 40px rgba(124,58,237,0.5)', '0 0 20px rgba(124,58,237,0.3)'] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #6366f1)' }}
        >
          <Zap size={32} className="text-white" />
        </motion.div>

        <div className="text-center">
          <h1 className="text-xl font-semibold text-text-0 tracking-tight">VibeTerminal</h1>
          <p className="text-ui text-text-2 mt-1">AI-powered terminal workspace</p>
        </div>
      </motion.div>

      {/* ACTION CARDS */}
      <div className="flex items-stretch gap-3">
        {cards.map((card, i) => (
          <motion.button
            key={card.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + i * 0.08 }}
            whileHover={{ y: -2, transition: { duration: 0.15 } }}
            onClick={card.action}
            className="flex flex-col gap-3 p-4 rounded-xl text-left cursor-pointer w-44"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = `linear-gradient(135deg, ${card.glow}, rgba(255,255,255,0.02))`;
              e.currentTarget.style.borderColor = `${card.color}33`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
            }}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: `${card.color}22`, border: `1px solid ${card.color}44`, color: card.color }}
            >
              {card.icon}
            </div>
            <div>
              <div className="text-heading text-text-0 font-medium">{card.title}</div>
              <div className="text-status text-text-2 mt-0.5">{card.desc}</div>
            </div>
            <div
              className="text-status px-1.5 py-0.5 rounded self-start"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#606060' }}
            >
              {card.shortcut}
            </div>
          </motion.button>
        ))}
      </div>

      {/* SHORTCUTS */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex items-center gap-4"
      >
        {[
          ['Ctrl+K', 'Command Palette'],
          ['Ctrl+B', 'Toggle Sidebar'],
          ['Ctrl+,', 'Settings'],
        ].map(([key, label]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className="text-status px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(255,255,255,0.05)', color: '#555', fontFamily: 'JetBrains Mono, monospace' }}
            >
              {key}
            </span>
            <span className="text-status text-text-2">{label}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
