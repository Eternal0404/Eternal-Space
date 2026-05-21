import { useBrowserStore } from '../../stores/browserStore';
import { X, Target } from 'lucide-react';
import type { ElementInfo } from '../../types';

interface ElementContextProps {
  element: ElementInfo;
}

export function ElementContext({ element }: ElementContextProps) {
  const { setSelectedElement } = useBrowserStore();
  const classStr = element.classes.length > 0 ? ` class="${element.classes.join(' ')}"` : '';
  const idStr = element.id ? ` id="${element.id}"` : '';

  return (
    <div className="mx-2 mb-1.5 p-2 bg-bg-1 border border-accent-violet/20 rounded animate-fade-in">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1">
          <Target size={10} className="text-accent-violet" />
          <span className="text-ui text-accent-violet">Selected Element</span>
        </div>
        <button onClick={() => setSelectedElement(null)} className="p-0.5 rounded hover:bg-bg-3 text-text-2 hover:text-text-0 transition-colors">
          <X size={10} />
        </button>
      </div>
      <div className="text-status font-mono text-text-1">
        <span className="text-accent-cyan">&lt;{element.tag}</span>
        {idStr && <span className="text-accent-amber">{idStr}</span>}
        {classStr && <span className="text-accent-green">{classStr}</span>}
        <span className="text-accent-cyan">&gt;</span>
      </div>
      <div className="text-status font-mono text-text-2 mt-0.5">Selector: {element.selector}</div>
      {element.text && <div className="text-status font-mono text-text-2 mt-0.5 truncate">Text: "{element.text.slice(0, 50)}{element.text.length > 50 ? '...' : ''}"</div>}
    </div>
  );
}
