import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import { AdminLoginView } from './components/AdminLoginView';
import { DashboardView } from './components/DashboardView';
import { FrontendFrame } from './components/FrontendFrame';
import {
  AddDecorModal,
  AddOrderModal,
  EditSidebarModal,
  IntegratePageModal,
} from './components/Modals';
import { ModuleFrame } from './components/ModuleFrame';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DEFAULT_DASHBOARD_STATE, MODULE_REGISTRY } from './data/defaultDashboard';
import {
  CuttingOrder,
  DashboardState,
  IntegratedPageLink,
  ModuleUndoStatus,
  PageSlug,
  SidebarItemConfig,
  TopBoardDecor,
} from './types';

interface ToastMessage {
  id: number;
  text: string;
  allowUndo: boolean;
}

type ViewMode = 'frontend' | 'adminLogin' | 'admin';

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    window.location.pathname === '/admin' ? 'adminLogin' : 'frontend'
  );

  const [activePage, setActivePage] = useState<PageSlug>('dashboard');
  const [dashboardState, setDashboardState] = useState<DashboardState>(DEFAULT_DASHBOARD_STATE);
  const [dashboardUndoCount, setDashboardUndoCount] = useState<number>(0);
  const [lastDashboardUndoLabel, setLastDashboardUndoLabel] = useState<string | null>(null);
  const [moduleUndo, setModuleUndo] = useState<ModuleUndoStatus>({
    slug: 'dashboard',
    canUndo: false,
    undoCount: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddOrder, setShowAddOrder] = useState(false);
  const [showAddDecor, setShowAddDecor] = useState(false);
  const [showIntegrate, setShowIntegrate] = useState(false);
  const [showEditSidebar, setShowEditSidebar] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pageSearchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((text: string, allowUndo = false) => {
    const id = Date.now();
    setToast({ id, text, allowUndo });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3500);
  }, []);

  const loadDashboard = useCallback(async (token: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        return false;
      }
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.dashboard) {
        setDashboardState(data.dashboard);
        setDashboardUndoCount(Number(data.undoCount) || 0);
        setLastDashboardUndoLabel(data.lastUndoLabel || null);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const handleAdminLogin = useCallback(
    async (token: string) => {
      const ok = await loadDashboard(token);
      if (!ok) {
        setAuthToken(null);
        setViewMode('adminLogin');
        return;
      }
      setAuthToken(token);
      setActivePage('dashboard');
      setViewMode('admin');
      if (window.location.pathname !== '/admin') {
        window.history.replaceState({}, '', '/admin');
      }
    },
    [loadDashboard]
  );

  const handleViewFrontend = useCallback(() => {
    setViewMode('frontend');
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const handleReturnToAdmin = useCallback(async () => {
    if (!authToken) {
      setViewMode('adminLogin');
      return;
    }
    const ok = await loadDashboard(authToken);
    if (!ok) {
      setAuthToken(null);
      setViewMode('adminLogin');
      return;
    }
    setViewMode('admin');
    if (window.location.pathname !== '/admin') {
      window.history.replaceState({}, '', '/admin');
    }
  }, [authToken, loadDashboard]);

  const handleSignOut = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors cleanly
    }
    setAuthToken(null);
    setActivePage('dashboard');
    setViewMode('frontend');
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const persistDashboardUpdate = useCallback(
    async (next: DashboardState, actionLabel: string) => {
      if (!authToken) {
        setViewMode('adminLogin');
        return;
      }
      setDashboardState(next);
      setDashboardUndoCount((c) => c + 1);
      setLastDashboardUndoLabel(actionLabel);

      try {
        const res = await fetch('/api/dashboard', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ dashboard: next, actionLabel }),
        });
        if (res.status === 401) {
          setAuthToken(null);
          setViewMode('adminLogin');
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setDashboardUndoCount(Number(data.undoCount) || 0);
          setLastDashboardUndoLabel(data.lastUndoLabel || actionLabel);
        }
      } catch {
        // Ignore network errors cleanly
      }
      showToast(actionLabel, true);
    },
    [authToken, showToast]
  );

  const handleDashboardUndo = useCallback(async () => {
    if (!authToken) {
      setViewMode('adminLogin');
      return;
    }
    try {
      const res = await fetch('/api/dashboard/undo', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        setAuthToken(null);
        setViewMode('adminLogin');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.restored && data.dashboard) {
          setDashboardState(data.dashboard);
          setDashboardUndoCount(Number(data.undoCount) || 0);
          setLastDashboardUndoLabel(data.lastUndoLabel || null);
          showToast(`Undid: ${data.undoneLabel || 'last change'}`, false);
        }
      }
    } catch {
      // Ignore network errors
    }
  }, [authToken, showToast]);

  const handleGlobalUndo = useCallback(() => {
    if (activePage === 'dashboard') {
      if (dashboardUndoCount > 0) {
        handleDashboardUndo();
      }
      return;
    }
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'PANELCUT_TRIGGER_UNDO' },
        window.location.origin
      );
      showToast(`Undid last action in ${MODULE_REGISTRY[activePage]?.title || activePage}`, false);
    }
  }, [activePage, dashboardUndoCount, handleDashboardUndo, showToast]);

  // Global keyboard shortcuts only active while inside authenticated Admin Dashboard
  useEffect(() => {
    if (viewMode !== 'admin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        pageSearchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isInput) {
          e.preventDefault();
          handleGlobalUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, handleGlobalUndo]);

  const handleAddOrder = (orderInput: Omit<CuttingOrder, 'id' | 'date' | 'time'>) => {
    const nextNum = 1049 + dashboardState.orders.length;
    const now = new Date();
    const newOrder: CuttingOrder = {
      ...orderInput,
      id: `ORD-2026-${nextNum}`,
      date: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextState: DashboardState = {
      ...dashboardState,
      orders: [newOrder, ...dashboardState.orders],
      recentActivity: [
        {
          id: `act-${Date.now()}`,
          group: 'Today' as const,
          badge: 'ADM',
          badgeTone: 'dark' as const,
          actor: 'admin',
          title: `Created ${newOrder.id}`,
          detail: `${newOrder.title} · ${newOrder.sheets} sheets`,
          time: newOrder.time,
        },
        ...dashboardState.recentActivity,
      ].slice(0, 8),
    };
    persistDashboardUpdate(nextState, `Added order ${newOrder.id}`);
  };

  const handleAddDecor = (decorInput: Omit<TopBoardDecor, 'id'>) => {
    const newDecor: TopBoardDecor = {
      ...decorInput,
      id: `dec-${Date.now()}`,
    };
    const nextDecors = [newDecor, ...dashboardState.topDecors].sort(
      (a, b) => b.sheets - a.sheets
    );
    const nextState: DashboardState = {
      ...dashboardState,
      topDecors: nextDecors,
    };
    persistDashboardUpdate(nextState, `Added top decor ${newDecor.name}`);
  };

  const handleAddIntegratedPage = (linkInput: Omit<IntegratedPageLink, 'id' | 'updatedAt'>) => {
    const newLink: IntegratedPageLink = {
      ...linkInput,
      id: `int-${Date.now()}`,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    const nextState: DashboardState = {
      ...dashboardState,
      integratedPages: [newLink, ...dashboardState.integratedPages],
    };
    persistDashboardUpdate(nextState, `Linked frontend route ${newLink.route}`);
  };

  const handleToggleIntegratedStatus = (id: string) => {
    const nextLinks = dashboardState.integratedPages.map((l) =>
      l.id === id ? { ...l, status: l.status === 'Active' ? ('Draft' as const) : ('Active' as const) } : l
    );
    persistDashboardUpdate(
      { ...dashboardState, integratedPages: nextLinks },
      'Toggled frontend route status'
    );
  };

  const handleSaveSidebar = (items: SidebarItemConfig[]) => {
    persistDashboardUpdate({ ...dashboardState, sidebarItems: items }, 'Updated sidebar menu');
  };

  const handleResetSidebar = () => {
    persistDashboardUpdate(
      { ...dashboardState, sidebarItems: DEFAULT_DASHBOARD_STATE.sidebarItems },
      'Reset sidebar menu to defaults'
    );
  };

  const handleDownloadGoDaddyZip = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/godaddy-zip', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setAuthToken(null);
        setViewMode('adminLogin');
        return;
      }
      if (!res.ok) {
        showToast('Could not download GoDaddy deployment zip', false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'panelcut-pro-godaddy.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloaded panelcut-pro-godaddy.zip', false);
    } catch {
      showToast('Download failed', false);
    }
  }, [authToken, showToast]);

  const activeNavConfig = dashboardState.sidebarItems.find((s) => s.id === activePage);
  const activeLabel = activeNavConfig?.label || 'DASHBOARD';

  const canUndoNow = activePage === 'dashboard' ? dashboardUndoCount > 0 : moduleUndo.canUndo;
  const activeUndoCount = activePage === 'dashboard' ? dashboardUndoCount : moduleUndo.undoCount;
  const undoTooltip =
    activePage === 'dashboard'
      ? lastDashboardUndoLabel
        ? `Undo: ${lastDashboardUndoLabel}`
        : 'Nothing to undo'
      : canUndoNow
      ? `Undo in ${activeLabel} (${activeUndoCount})`
      : `Nothing to undo in ${activeLabel}`;

  if (viewMode === 'frontend') {
    return (
      <FrontendFrame
        isAuthenticated={Boolean(authToken)}
        onAdminLogin={handleAdminLogin}
        onReturnToAdmin={handleReturnToAdmin}
      />
    );
  }

  if (viewMode === 'adminLogin' || !authToken) {
    return (
      <AdminLoginView
        onSuccess={handleAdminLogin}
        onBackToFrontend={handleViewFrontend}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#F4F6F9] text-[#0F172A]">
      <Sidebar
        items={dashboardState.sidebarItems}
        activePage={activePage}
        onSelectPage={(page) => setActivePage(page)}
        onOpenEditSidebar={() => setShowEditSidebar(true)}
        onOpenQuickAdd={() => setShowAddOrder(true)}
        onOpenIntegrate={() => setShowIntegrate(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        searchInputRef={pageSearchInputRef}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activePage={activePage}
          activeLabel={activeLabel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          vatIncluded={dashboardState.vatIncluded}
          onToggleVat={() =>
            persistDashboardUpdate(
              { ...dashboardState, vatIncluded: !dashboardState.vatIncluded },
              dashboardState.vatIncluded ? 'Switched pricing to Ex. VAT' : 'Switched pricing to Inc. VAT'
            )
          }
          onOpenIntegrate={() => setShowIntegrate(true)}
          canUndo={canUndoNow}
          undoCount={activeUndoCount}
          undoTooltip={undoTooltip}
          onUndo={handleGlobalUndo}
          onNavigateDashboard={() => setActivePage('dashboard')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onViewFrontend={handleViewFrontend}
          onSignOut={handleSignOut}
          onDownloadGoDaddyZip={handleDownloadGoDaddyZip}
        />

        <main className="flex-1 flex flex-col min-w-0">
          {activePage === 'dashboard' ? (
            <DashboardView
              state={dashboardState}
              searchQuery={searchQuery}
              onUpdateState={persistDashboardUpdate}
              onNavigate={(page) => setActivePage(page)}
              onOpenAddOrder={() => setShowAddOrder(true)}
              onOpenAddDecor={() => setShowAddDecor(true)}
              onOpenIntegrate={() => setShowIntegrate(true)}
            />
          ) : (
            <ModuleFrame
              slug={activePage}
              iframeRef={iframeRef}
              searchQuery={searchQuery}
              onUndoStatusChange={setModuleUndo}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <AddOrderModal
        open={showAddOrder}
        onClose={() => setShowAddOrder(false)}
        onAdd={handleAddOrder}
      />
      <AddDecorModal
        open={showAddDecor}
        onClose={() => setShowAddDecor(false)}
        onAdd={handleAddDecor}
      />
      <IntegratePageModal
        open={showIntegrate}
        onClose={() => setShowIntegrate(false)}
        links={dashboardState.integratedPages}
        onAddLink={handleAddIntegratedPage}
        onToggleStatus={handleToggleIntegratedStatus}
        onDownloadGoDaddyZip={handleDownloadGoDaddyZip}
      />
      <EditSidebarModal
        open={showEditSidebar}
        onClose={() => setShowEditSidebar(false)}
        items={dashboardState.sidebarItems}
        onSave={handleSaveSidebar}
        onResetDefaults={handleResetSidebar}
      />

      {/* Non-intrusive bottom toast with one-click Undo */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#0F172A] text-white rounded-xl px-3.5 py-2.5 shadow-xl flex items-center gap-3 text-[12px]">
          <span>{toast.text}</span>
          {toast.allowUndo && activePage === 'dashboard' && dashboardUndoCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setToast(null);
                handleDashboardUndo();
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
