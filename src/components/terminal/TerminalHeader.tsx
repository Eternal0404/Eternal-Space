import { useState, useRef, useEffect } from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';

interface TerminalHeaderProps {
  name: string;
  color: string;
  isActive: boolean;
  isMaximized: boolean;
  onClose: () => void;
  onRename: (name: string) => void;
  onToggleMaximize: () => void;
}

export function TerminalHeader({
  name,
  color,
  isMaximized,
  onClose,
  onRename,
  onToggleMaximize,
}: TerminalHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleRename = () => {
    if (editName.trim()) onRename(editName.trim());
    setIsEditing(false);
  };

  return (
    <div
      className="flex items-center gap-1.5 px-2 select-none flex-shrink-0"
      style={{
        height: 'var(--pane-header-h)',
        background: 'var(--bg-1)',
        borderBottom: '1px solid var(--border-0)',
        borderLeft: `3px solid ${color}`,
      }}
    >
      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onBlur={handleRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRename();
            if (e.key === 'Escape') { setEditName(name); setIsEditing(false); }
          }}
          className="flex-1 bg-transparent text-text-0 text-ui font-mono outline-none"
        />
      ) : (
        <span
          className="flex-1 text-ui text-text-1 truncate cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap"
          onDoubleClick={() => setIsEditing(true)}
        >
          {name}
        </span>
      )}
      <div className="flex items-center gap-0.5 opacity-0 hover:opacity-100 transition-opacity" style={{ opacity: undefined }}>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleMaximize(); }}
          className="p-0.5 rounded text-text-2 hover:text-text-0 hover:bg-bg-4 transition-colors"
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="p-0.5 rounded text-text-2 hover:text-accent-rose hover:bg-bg-4 transition-colors"
          title="Close"
        >
          <X size={11} />
        </button>
      </div>
    </div>
  );
}
