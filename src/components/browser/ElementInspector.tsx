import { useBrowserStore } from '../../stores/browserStore';
import { X, ChevronDown, ChevronUp, Target } from 'lucide-react';
import { useState } from 'react';

export function ElementInspector() {
  const { selectedElement, setSelectedElement } = useBrowserStore();
  const [expanded, setExpanded] = useState(false);

  if (!selectedElement) return null;

  const el = selectedElement;
  const classStr = el.classes.length > 0 ? `.${el.classes.join('.')}` : '';
  const idStr = el.id ? `#${el.id}` : '';

  return (
    <div className="mx-1.5 mb-1.5 p-2 bg-bg-1 border border-accent-violet/20 rounded animate-fade-in">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1">
          <Target size={10} className="text-accent-violet" />
          <span className="text-ui text-accent-violet">Selected</span>
        </div>
        <button onClick={() => setSelectedElement(null)} className="p-0.5 rounded hover:bg-bg-3 text-text-2 hover:text-text-0 transition-colors">
          <X size={10} />
        </button>
      </div>
      <div className="text-status font-mono text-text-1 mb-0.5">
        <span className="text-accent-cyan">&lt;{el.tag}</span>
        {idStr && <span className="text-accent-amber">{idStr}</span>}
        {classStr && <span className="text-accent-green">{classStr}</span>}
        <span className="text-accent-cyan">&gt;</span>
      </div>
      <div className="text-status font-mono text-text-2">Selector: {el.selector}</div>
      {el.text && <div className="text-status font-mono text-text-2 mt-0.5 truncate">Text: "{el.text.slice(0, 60)}{el.text.length > 60 ? '...' : ''}"</div>}
      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-0.5 mt-1 text-status text-text-2 hover:text-text-0 transition-colors">
        {expanded ? <ChevronUp size={9} /> : <ChevronDown size={9} />}
        <span>Details</span>
      </button>
      {expanded && (
        <div className="mt-1 p-1.5 bg-bg-0 rounded border border-border-0 text-status font-mono space-y-0.5">
          <div><span className="text-text-2">id:</span> <span className="text-accent-cyan">{el.id || 'null'}</span></div>
          <div><span className="text-text-2">class:</span> <span className="text-accent-cyan">{el.classes.join(' ') || 'null'}</span></div>
          {Object.entries(el.computedStyles).map(([key, value]) => (
            <div key={key}><span className="text-text-2">{key}:</span> <span className="text-text-1">{value}</span></div>
          ))}
        </div>
      )}
    </div>
  );
}
