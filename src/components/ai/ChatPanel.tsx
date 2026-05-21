import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, User, ArrowUp, Square } from 'lucide-react';
import { useAIStore } from '../../stores/aiStore';
import { useBrowserStore } from '../../stores/browserStore';
import { sendMessageToAI } from '../../lib/ai';
import { ElementContext } from './ElementContext';
import { ToolCallRenderer } from './ToolCallRenderer';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

export function ChatPanel() {
  const { messages, isStreaming } = useAIStore();
  const { selectedElement } = useBrowserStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    sendMessageToAI(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const visibleMessages = messages.slice(-100);

  return (
    <div className="flex flex-col h-full min-h-0">

      {/* MESSAGES AREA */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {visibleMessages.length === 0 && (
          <div className="flex items-center justify-center h-full text-text-2 text-ui">
            <div className="text-center">
              <Sparkles size={20} className="mx-auto text-violet/40 mb-1" />
              <p className="text-ui">Ask me to code, debug, or browse.</p>
            </div>
          </div>
        )}

        {visibleMessages.map((msg, i) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.02, 0.3) }}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {msg.toolCalls && msg.toolCalls.length > 0 && (
              <div className="mb-1.5 space-y-1">
                {msg.toolCalls.map((tc) => (
                  <ToolCallRenderer key={tc.id} toolCall={tc} />
                ))}
              </div>
            )}

            {msg.content && (
              <>
                {/* AVATAR */}
                {msg.role !== 'tool' && (
                  <div
                    className="shrink-0 w-6 h-6 rounded flex items-center justify-center mt-0.5"
                    style={{
                      background: msg.role === 'user'
                        ? 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(6,182,212,0.1))'
                        : 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(99,102,241,0.1))',
                      border: `1px solid ${msg.role === 'user' ? 'rgba(6,182,212,0.3)' : 'rgba(124,58,237,0.3)'}`,
                    }}
                  >
                    {msg.role === 'user'
                      ? <User size={10} style={{ color: '#06b6d4' }} />
                      : <Sparkles size={10} style={{ color: '#8b5cf6' }} />
                    }
                  </div>
                )}

                {/* BUBBLE */}
                <div className="flex-1 min-w-0">
                  <div className="text-status mb-0.5" style={{ color: msg.role === 'user' ? '#06b6d4' : msg.role === 'tool' ? '#606060' : '#8b5cf6' }}>
                    {msg.role === 'user' ? 'You' : msg.role === 'tool' ? 'Tool' : 'AI'}
                  </div>
                  <div
                    className="rounded-lg px-3 py-2"
                    style={{
                      background: msg.role === 'user'
                        ? 'linear-gradient(135deg, rgba(6,182,212,0.08), rgba(6,182,212,0.04))'
                        : msg.role === 'tool'
                          ? 'rgba(255,255,255,0.02)'
                          : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${msg.role === 'user' ? 'rgba(6,182,212,0.15)' : msg.role === 'tool' ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.06)'}`,
                      fontSize: '12px',
                      lineHeight: '1.6',
                    }}
                  >
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({ className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            const codeStr = String(children).replace(/\n$/, '');
                            return match ? (
                              <SyntaxHighlighter
                                style={vscDarkPlus}
                                language={match[1]}
                                PreTag="div"
                                customStyle={{ margin: '0.5rem 0', borderRadius: '4px', fontSize: '11px' }}
                              >
                                {codeStr}
                              </SyntaxHighlighter>
                            ) : (
                              <code className="px-1 py-0.5 bg-bg-0 rounded text-cyan font-mono text-[11px]" {...props}>
                                {children}
                              </code>
                            );
                          },
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <span className={msg.role === 'tool' ? 'font-mono text-status whitespace-pre-wrap overflow-x-auto' : 'text-text-0'}>
                        {msg.content}
                      </span>
                    )}
                    {msg.isStreaming && <span className="streaming-cursor" />}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {selectedElement && <ElementContext element={selectedElement} />}

      {/* INPUT AREA */}
      <div className="shrink-0 px-3 pb-3 pt-1.5">
        <div
          className="flex items-end gap-2 rounded-lg p-2"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.07)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me to code, debug, or browse..."
            className="flex-1 bg-transparent text-text-0 resize-none outline-none"
            style={{
              fontSize: '12px',
              lineHeight: '1.5',
              minHeight: '20px',
              maxHeight: '120px',
              fontFamily: 'Inter, sans-serif',
            }}
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className={`shrink-0 w-7 h-7 rounded flex items-center justify-center transition-all ${
              isStreaming
                ? 'btn-danger'
                : input.trim()
                  ? 'btn-primary'
                  : 'btn-ghost opacity-40'
            }`}
            title={isStreaming ? 'Stop' : 'Send'}
          >
            {isStreaming ? <Square size={11} /> : <ArrowUp size={11} />}
          </button>
        </div>
      </div>
    </div>
  );
}
