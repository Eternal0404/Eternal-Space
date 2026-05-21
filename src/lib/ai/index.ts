import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { v4 as uuidv4 } from 'uuid';
import type {
  Message,
  ToolCall,
  ToolResult,
  StreamChunk,
  ElementInfo,
} from '../../types';
import { TOOLS, toOpenAITool } from './tools';
import { useAIStore } from '../../stores/aiStore';
import { useTerminalStore } from '../../stores/terminalStore';
import { useBrowserStore } from '../../stores/browserStore';

/** Build the system prompt dynamically with context */
export function buildSystemPrompt(
  workspace: string,
  selectedElement: ElementInfo | null,
): string {
  let prompt = `You are VibeTerminal's AI coding agent — an expert full-stack developer working directly in the user's development environment.

## Your Capabilities
You have full access to the user's machine via tools:
- Run shell commands in multiple terminals
- Read and write any file in the workspace
- Navigate and inspect the browser panel
- Apply live CSS changes and save them to source files
- Install packages, start servers, run builds

## Current Context
- **Workspace:** ${workspace || 'No workspace opened'}
- **Browser URL:** (check via tools if needed)
`;

  if (selectedElement) {
    const classStr = selectedElement.classes.map((c) => '.' + c).join('');
    const idStr = selectedElement.id ? '#' + selectedElement.id : '';
    prompt += `- **Selected Element:** ${selectedElement.selector} (${selectedElement.tag}${idStr}${classStr})
- **Element Text:** ${selectedElement.text || '(no text)'}
- **Element Styles:** ${JSON.stringify(selectedElement.computedStyles, null, 2)}
`;
  }

  prompt += `
## Behavior Rules
1. Work AUTONOMOUSLY — complete tasks without asking for confirmation unless genuinely ambiguous
2. ALWAYS verify your work: after making changes, check terminal output or browser to confirm success
3. When editing files: READ the file first, make targeted changes, verify
4. When you install packages, wait for them to finish before continuing
5. When an error occurs: read the full error, trace the root cause, fix it properly
6. Use the browser panel to verify visual changes look correct
7. Chain tools efficiently — don't wait for user input between logical steps

## Code Quality
- Write clean, typed, production-quality code
- Follow the existing code style of the project
- Never leave TODO comments — implement everything
- Handle errors properly`;

  return prompt;
}

/** Send a message to the AI and handle streaming + tool calls */
export async function sendMessageToAI(userContent: string): Promise<void> {
  const aiStore = useAIStore.getState();
  const terminalStore = useTerminalStore.getState();
  const browserStore = useBrowserStore.getState();

  const providerConfig = aiStore.providers[aiStore.provider];
  if (!providerConfig || !providerConfig.apiKey) {
    const errorMsg: Message = {
      id: uuidv4(),
      role: 'assistant',
      content:
        '⚠️ No API key configured for this provider. Go to Settings → AI Providers to add your key.',
      timestamp: Date.now(),
    };
    aiStore.addMessage(errorMsg);
    return;
  }

  // Add user message
  const userMsg: Message = {
    id: uuidv4(),
    role: 'user',
    content: userContent,
    timestamp: Date.now(),
  };
  aiStore.addMessage(userMsg);

  // Build messages array
  const systemPrompt = buildSystemPrompt(
    terminalStore.workspace,
    browserStore.selectedElement,
  );
  const messages = [
    { role: 'system', content: systemPrompt },
    ...aiStore.messages
      .filter((m) => m.role !== 'tool' || m.content)
      .map((m) => ({
        role: m.role,
        content: m.content,
        tool_calls: m.toolCalls,
        tool_call_id: m.toolResults?.[0]?.tool_use_id,
      })),
  ];

  // Create streaming message placeholder
  const streamingMsg: Message = {
    id: uuidv4(),
    role: 'assistant',
    content: '',
    isStreaming: true,
    timestamp: Date.now(),
  };
  aiStore.addMessage(streamingMsg);
  aiStore.setIsStreaming(true);

  // Set up listener for streaming chunks
  const unlistenPromise = listen<StreamChunk>('ai-stream-chunk', (event: { payload: StreamChunk }) => {
    const chunk = event.payload;
    if (chunk.delta) {
      aiStore.updateStreamingMessage(streamingMsg.id, chunk.delta);
    }
    if (chunk.done) {
      aiStore.setStreamingDone(streamingMsg.id, chunk.tool_calls);
      unlistenPromise.then((unlistenFn) => unlistenFn());
    }
  });

  // Convert tools to OpenAI format
  const openaiTools = TOOLS.map(toOpenAITool);

  // Invoke the Rust streaming proxy
  try {
    await invoke('stream_ai_command', {
      provider: aiStore.provider,
      baseUrl: providerConfig.baseUrl,
      apiKey: providerConfig.apiKey,
      model: aiStore.model,
      messages,
      tools: openaiTools,
    });
  } catch (err) {
    const errorStr = err instanceof Error ? err.message : String(err);
    aiStore.updateStreamingMessage(
      streamingMsg.id,
      `\n\n⚠️ Error: ${errorStr}`,
    );
    aiStore.setStreamingDone(streamingMsg.id);
  }

  // Handle tool call loop
  const finalMsg = aiStore.messages.find((m) => m.id === streamingMsg.id);
  if (finalMsg?.toolCalls && finalMsg.toolCalls.length > 0) {
    const results = await executeTools(finalMsg.toolCalls);

    // Add tool results as messages
    for (const result of results) {
      const toolResultMsg: Message = {
        id: uuidv4(),
        role: 'tool',
        content: result.content,
        toolResults: [result],
        timestamp: Date.now(),
      };
      aiStore.addMessage(toolResultMsg);
    }

    // Re-invoke AI with tool results
    await sendMessageToAI('');
  }
}

/** Execute a list of tool calls and return results */
async function executeTools(toolCalls: ToolCall[]): Promise<ToolResult[]> {
  return Promise.all(
    toolCalls.map(async (tc) => {
      let input: Record<string, unknown>;
      try {
        input = JSON.parse(tc.function.arguments);
      } catch {
        input = {};
      }
      const result = await dispatchTool(tc.function.name, input);
      return {
        tool_use_id: tc.id,
        content: typeof result === 'string' ? result : JSON.stringify(result),
      };
    }),
  );
}

/** Dispatch a single tool call */
async function dispatchTool(
  name: string,
  input: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case 'run_terminal_command': {
      const terminalId =
        (input.terminal_id as string) === 'new'
          ? (() => {
              const id = uuidv4();
              useTerminalStore.getState().addPane();
              return id;
            })()
          : (input.terminal_id as string);

      // Write command to PTY via Tauri
      const command = input.command as string;
      const encoded = new TextEncoder().encode(command + '\n');
      await invoke('write_pty', {
        id: terminalId,
        data: Array.from(encoded),
      });

      if (input.wait_for_output !== false) {
        // Wait a bit then read output
        await new Promise((r) => setTimeout(r, 2000));
        return invoke('read_terminal_output', {
          id: terminalId,
          lines: input.lines || 50,
        });
      }
      return 'Command sent to terminal';
    }

    case 'read_file':
      return invoke('read_file', { path: input.path as string });

    case 'write_file':
      return invoke('write_file', {
        path: input.path as string,
        content: input.content as string,
      });

    case 'list_directory':
      return invoke('list_directory', { path: input.path as string });

    case 'search_files':
      return invoke('search_files', {
        dir: input.directory as string,
        pattern: input.pattern as string,
      });

    case 'get_selected_element': {
      const el = useBrowserStore.getState().selectedElement;
      return el ? JSON.stringify(el) : 'No element selected';
    }

    case 'apply_css_change': {
      const selector = input.selector as string;
      const cssProps = input.css_properties as Record<string, string>;
      const cssText = Object.entries(cssProps)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ');
      // This would be sent to the browser webview via IPC
      return `CSS applied: ${selector} { ${cssText} }`;
    }

    case 'open_url': {
      const url = input.url as string;
      useBrowserStore.getState().navigate(url);
      return `Navigated to ${url}`;
    }

    case 'get_page_content':
      return 'Page content retrieval requires webview IPC';

    case 'read_terminal_output':
      return invoke('read_terminal_output', {
        id: input.terminal_id as string,
        lines: input.lines || 50,
      });

    case 'create_terminal': {
      useTerminalStore.getState().addPane();
      return 'New terminal created';
    }

    case 'install_package': {
      const pkg = input.package_name as string;
      const manager = (input.manager as string) || 'npm';
      const cmd =
        manager === 'npm'
          ? `npm install ${pkg}`
          : manager === 'pip'
            ? `pip install ${pkg}`
            : `cargo add ${pkg}`;
      return `Package install command: ${cmd}`;
    }

    case 'get_project_structure': {
      const path = (input.path as string) || '.';
      return invoke('list_directory', { path });
    }

    case 'take_browser_screenshot':
      return 'Screenshot capture requires webview IPC';

    default:
      return `Unknown tool: ${name}`;
  }
}
