import { useSwarmStore } from '../../stores/swarmStore';
import { useTerminalStore } from '../../stores/terminalStore';
import { useAIStore } from '../../stores/aiStore';
import { sendMessageToAI } from '../ai';

export async function runSwarm(
  objective: string,
  agentCount: number,
): Promise<void> {
  const stores = {
    swarm: useSwarmStore.getState(),
    terminal: useTerminalStore.getState(),
    ai: useAIStore.getState(),
  };

  stores.swarm.startSwarm(objective, agentCount);

  const coordinatorPrompt = `
You are the Coordinator Agent in a multi-agent swarm.
The user's objective: "${objective}"

Break this into ${agentCount} parallel sub-tasks.
Assign each to a specialized agent role: Frontend, Backend, Database, Testing.
Return a JSON plan with tasks, dependencies, and terminal commands.`;

  sendMessageToAI(coordinatorPrompt);
}

export async function stopSwarm(): Promise<void> {
  useSwarmStore.getState().stopSwarm();
}
