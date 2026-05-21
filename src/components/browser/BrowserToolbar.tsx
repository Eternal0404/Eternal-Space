import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw, Eye, Camera, Code, Smartphone, Tablet, Monitor, Globe } from 'lucide-react';
import { useBrowserStore } from '../../stores/browserStore';

export function BrowserToolbar() {
  const { url, isInspectorMode, navigate, goBack, goForward, refresh, setInspectorMode } = useBrowserStore();
  const [inputUrl, setInputUrl] = useState(url);

  useEffect(() => { setInputUrl(url); }, [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let target = inputUrl.trim();
    if (!target) return;
    if (!target.startsWith('http://') && !target.startsWith('https://')) target = 'https://' + target;
    navigate(target);
  };

  return (
    <div
      className="flex items-center gap-1 px-2 py-1.5"
      style={{
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(255,255,255,0.02)',
      }}
    >
      {/* NAV BUTTONS */}
      <div className="flex items-center gap-0.5">
        <button onClick={goBack} className="btn btn-ghost p-1" title="Back"><ArrowLeft size={11} /></button>
        <button onClick={goForward} className="btn btn-ghost p-1" title="Forward"><ArrowRight size={11} /></button>
        <button onClick={refresh} className="btn btn-ghost p-1" title="Refresh"><RefreshCw size={11} /></button>
      </div>

      {/* URL INPUT */}
      <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-1.5">
        <div className="relative flex-1">
          <Globe size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-2" />
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="Enter URL..."
            className="input pl-7 w-full"
          />
        </div>
      </form>

      {/* ACTION BUTTONS */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={() => setInspectorMode(!isInspectorMode)}
          className={`p-1 rounded transition-colors ${isInspectorMode ? 'btn-primary' : 'btn-ghost'}`}
          title="Inspector"
        >
          <Eye size={11} />
        </button>
        <button className="btn btn-ghost p-1" title="Screenshot"><Camera size={11} /></button>
        <button className="btn btn-ghost p-1" title="Dev Tools"><Code size={11} /></button>
      </div>

      {/* DEVICE SWITCHER */}
      <div className="flex items-center gap-0.5 ml-1 pl-1.5" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
        <button className="btn btn-ghost p-1" title="Mobile"><Smartphone size={11} /></button>
        <button className="btn btn-ghost p-1" title="Tablet"><Tablet size={11} /></button>
        <button className="btn btn-ghost p-1" title="Desktop"><Monitor size={11} /></button>
      </div>
    </div>
  );
}
