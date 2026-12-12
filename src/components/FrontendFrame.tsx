import React, { useEffect } from 'react';
import { LayoutDashboard } from 'lucide-react';

interface FrontendFrameProps {
  isAuthenticated: boolean;
  onAdminLogin: (token: string) => void;
  onReturnToAdmin: () => void;
}

export const FrontendFrame: React.FC<FrontendFrameProps> = ({
  isAuthenticated,
  onAdminLogin,
  onReturnToAdmin,
}) => {
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (
        data.type === 'PANELCUT_ADMIN_LOGIN' &&
        typeof data.token === 'string' &&
        data.token.trim().length > 0
      ) {
        onAdminLogin(data.token);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAdminLogin]);

  return (
    <div className="relative w-full h-screen bg-white overflow-hidden">
      <iframe
        src="/frontend.html"
        title="PANELCRAFT — Bespoke CNC Panel Cutting & Architecture"
        className="w-full h-screen border-0 block bg-white"
      />

      {isAuthenticated && (
        <button
          type="button"
          onClick={onReturnToAdmin}
          className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12px] font-semibold shadow-lg border border-white/15 transition cursor-pointer"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>Return to Admin Dashboard</span>
        </button>
      )}
    </div>
  );
};
