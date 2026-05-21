import { useState, useEffect } from 'react';
import { Folder, File, ChevronRight, FolderOpen, Search, RefreshCw } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { FileEntry } from '../../types';

interface LeftSidebarProps {
  workspace: string;
  onFileSelect?: (path: string) => void;
}

export function LeftSidebar({ workspace, onFileSelect }: LeftSidebarProps) {
  const [tree, setTree] = useState<FileEntry[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!workspace) return;
    loadDirectory(workspace);
    listen('file-changed', () => { loadDirectory(workspace); });
  }, [workspace]);

  const loadDirectory = async (path: string) => {
    try {
      const entries = await invoke<FileEntry[]>('list_directory', { path });
      setTree(entries);
    } catch {
      // Workspace may not be set yet
    }
  };

  const toggleExpand = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const matchesSearch = (entry: FileEntry): boolean => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    if (entry.name.toLowerCase().includes(q)) return true;
    if (entry.children) return entry.children.some(matchesSearch);
    return false;
  };

  const renderTree = (entries: FileEntry[], depth: number) => {
    return entries.filter(matchesSearch).map((entry) => {
      const isExpanded = expanded.has(entry.path);
      const paddingLeft = depth * 12;

      if (entry.is_dir) {
        return (
          <div key={entry.path}>
            <button
              onClick={() => toggleExpand(entry.path)}
              className="flex items-center gap-1.5 w-full text-left py-0.5 px-2 rounded group hover:bg-white/5 transition-colors"
              style={{ paddingLeft: paddingLeft + 8 }}
            >
              <ChevronRight
                size={10}
                className={`text-text-2 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-90' : ''}`}
              />
              {isExpanded ? <FolderOpen size={11} style={{ color: '#f59e0b' }} className="flex-shrink-0" /> : <Folder size={11} style={{ color: '#f59e0b' }} className="flex-shrink-0" />}
              <span className="text-ui truncate" style={{ color: isExpanded ? '#d0d0d0' : '#888888' }}>
                {entry.name}
              </span>
            </button>
            {isExpanded && entry.children && <div>{renderTree(entry.children, depth + 1)}</div>}
          </div>
        );
      }

      return (
        <button
          key={entry.path}
          onClick={() => onFileSelect?.(entry.path)}
          className="flex items-center gap-1.5 w-full text-left py-0.5 px-2 rounded hover:bg-white/5 transition-colors"
          style={{ paddingLeft: paddingLeft + 20 }}
        >
          <span style={{ width: 10 }} className="flex-shrink-0" />
          <File size={11} className="text-text-2 flex-shrink-0" />
          <span className="text-ui truncate" style={{ color: '#888888' }}>
            {entry.name}
          </span>
        </button>
      );
    });
  };

  return (
    <div className="flex flex-col h-full">

      {/* HEADER */}
      <div
        className="flex items-center justify-between px-3 shrink-0"
        style={{ height: 'var(--pane-header-h)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <span className="text-status font-semibold tracking-widest text-text-2 uppercase">
          Explorer
        </span>
        <div className="flex items-center gap-0.5">
          <button className="btn btn-ghost p-1" title="Refresh">
            <RefreshCw size={11} className="text-text-2" />
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="px-2 py-2 shrink-0">
        <div className="relative">
          <Search size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            className="input pl-7"
          />
        </div>
      </div>

      {/* FILE TREE */}
      <div className="flex-1 overflow-y-auto px-1 pb-2">
        {workspace ? renderTree(tree, 0) : (
          <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <FolderOpen size={16} className="text-text-2" />
            </div>
            <div className="text-center">
              <p className="text-ui text-text-2">No workspace</p>
              <button
                className="text-status mt-2 underline"
                style={{ color: '#7c3aed' }}
              >
                Open folder
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
