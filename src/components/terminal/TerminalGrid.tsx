import { TerminalPane } from './TerminalPane';
import { useTerminalStore } from '../../stores/terminalStore';
import { Plus } from 'lucide-react';

export function TerminalGrid() {
  const { panes, activePane, workspace, addPane, removePane, renamePane, setActive, toggleMaximize } =
    useTerminalStore();

  const maximizedPane = panes.find((p) => p.isMaximized);
  const visiblePanes = maximizedPane ? [maximizedPane] : panes;

  const cols = maximizedPane
    ? 1
    : panes.length <= 1
      ? 1
      : panes.length <= 2
        ? 2
        : panes.length <= 4
          ? 2
          : 3;

  return (
    <div className="flex flex-col h-full bg-bg-0">
      <div
        className="flex-1 min-h-0"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${Math.ceil(visiblePanes.length / cols)}, 1fr)`,
          gap: '1px',
          backgroundColor: 'var(--border-0)',
        }}
      >
        {visiblePanes.map((pane) => (
          <TerminalPane
            key={pane.id}
            id={pane.id}
            name={pane.name}
            color={pane.color}
            isActive={pane.id === activePane}
            isMaximized={pane.isMaximized}
            workspace={workspace}
            onActivate={() => setActive(pane.id)}
            onClose={() => removePane(pane.id)}
            onRename={(name) => renamePane(pane.id, name)}
            onToggleMaximize={() => toggleMaximize(pane.id)}
          />
        ))}
      </div>
      {!maximizedPane && (
        <button
          onClick={() => addPane()}
          className="flex items-center justify-center gap-1.5 py-1.5 text-ui text-text-2 hover:text-accent-violet hover:bg-bg-1 transition-colors border-t border-border-0"
        >
          <Plus size={11} />
          <span>Add Terminal</span>
        </button>
      )}
    </div>
  );
}
