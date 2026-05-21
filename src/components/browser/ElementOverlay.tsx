import type { ElementInfo } from '../../types';

interface ElementOverlayProps {
  element: ElementInfo;
}

export function ElementOverlay({ element }: ElementOverlayProps) {
  return (
    <div className="absolute top-2 left-2 z-10 px-2 py-1 bg-accent/90 text-white text-status font-mono rounded shadow-lg pointer-events-none">
      {element.tag}
      {element.id ? `#${element.id}` : ''}
      {element.classes.length > 0 ? `.${element.classes[0]}` : ''}
    </div>
  );
}
