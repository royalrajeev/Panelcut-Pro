import React, { useEffect } from 'react';
import { MODULE_REGISTRY } from '../data/defaultDashboard';
import { ModuleUndoStatus, PageSlug } from '../types';

interface ModuleFrameProps {
  slug: Exclude<PageSlug, 'dashboard'>;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  searchQuery: string;
  onUndoStatusChange: (status: ModuleUndoStatus) => void;
}

export const ModuleFrame: React.FC<ModuleFrameProps> = ({
  slug,
  iframeRef,
  searchQuery,
  onUndoStatusChange,
}) => {
  const meta = MODULE_REGISTRY[slug];

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'PANELCUT_MODULE_UNDO_STATE' && data.slug === slug) {
        onUndoStatusChange({
          slug,
          canUndo: Boolean(data.canUndo),
          undoCount: Number(data.undoCount) || 0,
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [slug, onUndoStatusChange]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage({ type: 'PANELCUT_SEARCH_QUERY', query: searchQuery }, window.location.origin);
    }
  }, [searchQuery, iframeRef]);

  return (
    <div className="flex-1 w-full h-full min-h-[calc(100vh-3rem)] bg-[#F4F6F9]">
      <iframe
        key={meta.slug}
        ref={iframeRef}
        src={meta.modulePath}
        title={meta.description}
        onLoad={() => {
          onUndoStatusChange({ slug, canUndo: false, undoCount: 0 });
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'PANELCUT_REQUEST_UNDO_STATE' },
            window.location.origin
          );
        }}
        className="w-full h-[calc(100vh-3rem)] border-0 block bg-[#F4F6F9]"
      />
    </div>
  );
};
