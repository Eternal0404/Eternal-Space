import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Wrench } from 'lucide-react';
import type { ToolCall } from '../../types';

interface ToolCallRendererProps {
  toolCall: ToolCall;
}

export function ToolCallRenderer({ toolCall }: ToolCallRendererProps) {
  const [expanded, setExpanded] = useState(false);

  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(toolCall.function.arguments);
  } catch {
    args = { raw: toolCall.function.arguments };
  }

  return (
    <div className="border border-border-0 rounded bg-bg-0 animate-fade-in overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1.5 w-full px-2 py-1 hover:bg-bg-3 transition-colors">
        <Loader2 size={10} className="text-accent-cyan animate-spin flex-shrink-0" />
        <Wrench size={10} className="text-accent-cyan/60 flex-shrink-0" />
        <span className="text-status font-mono text-accent-cyan">{toolCall.function.name}</span>
        {expanded ? <ChevronUp size={9} className="text-text-2 ml-auto" /> : <ChevronDown size={9} className="text-text-2 ml-auto" />}
      </button>
      {expanded && (
        <div className="px-2 pb-2 text-status font-mono">
          <div className="text-text-2 mb-1 text-[10px] uppercase tracking-wider">Arguments</div>
          <pre className="text-text-1 whitespace-pre-wrap break-all text-[10px] bg-bg-2 rounded p-2 border border-border-0">
            {JSON.stringify(args, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
