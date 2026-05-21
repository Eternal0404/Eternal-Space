import { useBrowserStore } from '../../stores/browserStore';
import { useEffect, useRef } from 'react';
import { BrowserToolbar } from '../browser/BrowserToolbar';
import { ElementInspector } from '../browser/ElementInspector';

export function BrowserPanel() {
  const { url, isInspectorMode, setSelectedElement } = useBrowserStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!iframeRef.current) return;
    if (isInspectorMode) {
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'vibe-element-selected') setSelectedElement(event.data.data);
      };
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }
  }, [isInspectorMode, setSelectedElement]);

  useEffect(() => {
    const handleRefresh = () => { if (iframeRef.current) iframeRef.current.src = iframeRef.current.src; };
    window.addEventListener('browser-refresh', handleRefresh);
    return () => window.removeEventListener('browser-refresh', handleRefresh);
  }, []);

  return (
    <div className="flex flex-col h-full min-h-0">
      <BrowserToolbar />
      <div className="flex-1 min-h-0 relative bg-white">
        {url ? (
          <iframe
            ref={iframeRef}
            src={url}
            className="w-full h-full"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            title="Browser"
          />
        ) : (
          <div className="flex items-center justify-center h-full" style={{ background: 'rgba(0,0,0,0.3)' }}>
            <div className="text-center">
              <div
                className="w-10 h-10 rounded-xl mx-auto mb-2 flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#606060" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <p className="text-ui" style={{ fontSize: '12px', color: '#888888' }}>Browser Panel</p>
              <p className="text-status" style={{ fontSize: '11px', color: '#606060', marginTop: '2px' }}>Enter a URL to preview</p>
            </div>
          </div>
        )}
      </div>
      <ElementInspector />
    </div>
  );
}
