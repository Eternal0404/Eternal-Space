import { create } from 'zustand';

export type AgentRole = 'coordinator' | 'frontend' | 'backend' | 'db' | 'test' | 'custom';
export type AgentStatus = 'idle' | 'thinking' | 'executing' | 'done' | 'error';

export interface SwarmAgent {
  id: string;
  name: string;
  role: AgentRole;
  color: string;
  status: AgentStatus;
  terminalId: string;
  currentTask: string;
  completedTasks: string[];
}

interface SwarmStore {
  agents: SwarmAgent[];
  isActive: boolean;
  globalObjective: string;
  coordinatorMessage: string;
  tokenCount: number;
  startTime: number | null;

  startSwarm: (objective: string, agentCount: number) => void;
  stopSwarm: () => void;
  addAgent: (agent: Omit<SwarmAgent, 'completedTasks'>) => void;
  removeAgent: (id: string) => void;
  setAgentStatus: (id: string, status: AgentStatus) => void;
  setAgentTask: (id: string, task: string) => void;
  completeAgentTask: (id: string, task: string) => void;
  setCoordinatorMessage: (msg: string) => void;
  updateTokenCount: (count: number) => void;
}

const AGENT_COLORS = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6'];

const DEFAULT_ROLES: AgentRole[] = ['frontend', 'backend', 'db', 'test'];

export const useSwarmStore = create<SwarmStore>((set) => ({
  agents: [],
  isActive: false,
  globalObjective: '',
  coordinatorMessage: '',
  tokenCount: 0,
  startTime: null,

  startSwarm: (objective, agentCount) => {
    const count = Math.min(agentCount, 6);
    const roles = DEFAULT_ROLES.slice(0, count);
    const agents: SwarmAgent[] = [
      {
        id: 'coordinator',
        name: 'Coordinator',
        role: 'coordinator',
        color: '#f59e0b',
        status: 'thinking',
        terminalId: 'swarm-coordinator',
        currentTask: 'Breaking down task...',
        completedTasks: [],
      },
      ...roles.map((role, i) => ({
        id: `agent-${role}`,
        name: `${role.charAt(0).toUpperCase() + role.slice(1)} Agent`,
        role,
        color: AGENT_COLORS[i + 1] || AGENT_COLORS[i],
        status: i === 0 ? 'thinking' : 'idle' as AgentStatus,
        terminalId: `swarm-${role}`,
        currentTask: i === 0 ? 'Starting...' : 'Waiting...',
        completedTasks: [],
      })),
    ];
    set({ agents, isActive: true, globalObjective: objective, startTime: Date.now(), tokenCount: 0, coordinatorMessage: 'Analyzing objective...' });
  },

  stopSwarm: () => set({ agents: [], isActive: false, globalObjective: '', coordinatorMessage: '', tokenCount: 0, startTime: null }),

  addAgent: (agent) => set((s) => ({
    agents: [...s.agents, { ...agent, completedTasks: [] }],
  })),

  removeAgent: (id) => set((s) => ({
    agents: s.agents.filter((a) => a.id !== id),
  })),

  setAgentStatus: (id, status) => set((s) => ({
    agents: s.agents.map((a) => a.id === id ? { ...a, status } : a),
  })),

  setAgentTask: (id, task) => set((s) => ({
    agents: s.agents.map((a) => a.id === id ? { ...a, currentTask: task } : a),
  })),

  completeAgentTask: (id, task) => set((s) => ({
    agents: s.agents.map((a) => a.id === id ? { ...a, completedTasks: [...a.completedTasks, task], status: 'done' as AgentStatus, currentTask: '' } : a),
  })),

  setCoordinatorMessage: (msg) => set({ coordinatorMessage: msg }),
  updateTokenCount: (count) => set({ tokenCount: count }),
}));
