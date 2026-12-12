import React, { useMemo, useState } from 'react';
import {
  Boxes,
  Calendar,
  ChevronDown,
  ChevronRight,
  Code2,
  Hammer,
  HelpCircle,
  Layers,
  LayoutGrid,
  Megaphone,
  Palette,
  Pencil,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { PageSlug, SidebarItemConfig } from '../types';

interface SidebarProps {
  items: SidebarItemConfig[];
  activePage: PageSlug;
  onSelectPage: (page: PageSlug) => void;
  onOpenEditSidebar: () => void;
  onOpenQuickAdd: () => void;
  onOpenIntegrate: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

const ICON_MAP: Record<PageSlug, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutGrid,
  sales: ShoppingBag,
  decor: Layers,
  workshop: Hammer,
  employee: UserCheck,
  customers: Users,
  support: HelpCircle,
  marketing: Megaphone,
  design: Palette,
  'stoke-manager': Boxes,
  settings: Settings,
  appointments: Calendar,
};

export const Sidebar: React.FC<SidebarProps> = ({
  items,
  activePage,
  onSelectPage,
  onOpenEditSidebar,
  onOpenQuickAdd,
  onOpenIntegrate,
  mobileOpen,
  onCloseMobile,
  searchInputRef,
}) => {
  const [pageQuery, setPageQuery] = useState('');
  const [expandedMap, setExpandedMap] = useState<Partial<Record<PageSlug, boolean>>>({});

  const visibleItems = useMemo(() => {
    const q = pageQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.visible) return false;
      if (!q) return true;
      if (item.label.toLowerCase().includes(q)) return true;
      return Boolean(item.subLinks?.some((s) => s.label.toLowerCase().includes(q)));
    });
  }, [items, pageQuery]);

  const toggleExpand = (e: React.MouseEvent, id: PageSlug) => {
    e.stopPropagation();
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E9F0] select-none">
      {/* Compact brand header row */}
      <div className="h-12 px-3 flex items-center justify-between gap-1.5 border-b border-[#F1F5F9] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectPage('dashboard');
            onCloseMobile();
          }}
          className="font-display font-bold text-[14.5px] tracking-[-0.02em] text-[#0F172A] truncate cursor-pointer text-left"
        >
          PanelCut Pro
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenEditSidebar}
            title="Edit sidebar pages"
            className="inline-flex items-center gap-1 px-2 py-0.5 h-6.5 rounded-md border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[10.5px] font-medium text-[#475569] transition cursor-pointer"
          >
            <Pencil className="w-2.5 h-2.5 text-[#64748B]" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            title="New Cut Job / Order"
            className="w-6.5 h-6.5 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white inline-flex items-center justify-center transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden w-6.5 h-6.5 rounded-md border border-[#E2E8F0] text-[#475569] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Search pages input */}
      <div className="px-2.5 pt-2 pb-1.5 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={pageQuery}
            onChange={(e) => setPageQuery(e.target.value)}
            placeholder="Search pages..."
            className="w-full h-7.5 pl-7.5 pr-6 rounded-lg bg-[#F8FAFC] border border-[#E5E9F0] text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
          />
          {pageQuery ? (
            <button
              type="button"
              onClick={() => setPageQuery('')}
              className="absolute right-2 text-[#94A3B8] hover:text-[#475569] cursor-pointer"
              aria-label="Clear page search"
            >
              <X className="w-3 h-3" />
            </button>
          ) : (
            <span className="absolute right-2 text-[10px] font-mono text-[#94A3B8] pointer-events-none">
              /
            </span>
          )}
        </div>
      </div>

      {/* Tight, crisp menu list */}
      <nav className="flex-1 overflow-y-auto px-2 py-0.5 space-y-0.5" aria-label="Primary sections">
        {visibleItems.map((item) => {
          const Icon = ICON_MAP[item.id] || LayoutGrid;
          const isActive = activePage === item.id;
          const hasSubs = Boolean(item.subLinks && item.subLinks.length > 0);
          const isExpanded = Boolean(expandedMap[item.id]);

          return (
            <div key={item.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPage(item.id);
                    onCloseMobile();
                  }
                }}
                className={`group w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold tracking-[0.02em] transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#334155] hover:bg-[#F4F6F9] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-[#64748B] group-hover:text-[#0F172A]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                <span className="flex items-center gap-1 shrink-0">
                  {typeof item.badge === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-semibold leading-none ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {hasSubs && (
                    <button
                      type="button"
                      onClick={(e) => toggleExpand(e, item.id)}
                      aria-label={`Toggle ${item.label} shortcuts`}
                      className={`p-0.5 rounded transition ${
                        isActive
                          ? 'text-slate-300 hover:text-white'
                          : 'text-[#94A3B8] hover:text-[#475569]'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </span>
              </div>

              {hasSubs && isExpanded && (
                <div className="mt-0.5 ml-5 pl-2 border-l border-[#E5E9F0] space-y-0.5 py-0.5">
                  {item.subLinks!.map((sub) => (
                    <button
                      key={sub.label}
                      type="button"
                      onClick={() => {
                        onSelectPage(item.id);
                        onCloseMobile();
                      }}
                      className="w-full text-left px-2 py-1 rounded-md text-[10.5px] font-medium text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition cursor-pointer truncate"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {visibleItems.length === 0 && (
          <div className="px-3 py-5 text-center text-[11px] text-[#64748B]">
            No menu pages match &ldquo;{pageQuery}&rdquo;
          </div>
        )}
      </nav>

      {/* Bottom Integrate Page Footer */}
      <div className="p-2 border-t border-[#F1F5F9] shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenIntegrate();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[#334155] hover:bg-[#F4F6F9] hover:text-[#0F172A] transition cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
            <span className="truncate">Integrate Page</span>
          </span>
          <Code2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop compact rail */}
      <aside className="hidden lg:block w-[214px] shrink-0 h-screen sticky top-0 z-30">
        {renderNavContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[240px] max-w-[85vw] h-full z-10 shadow-xl">
            {renderNavContent()}
          </aside>
        </div>
      )}
    </>
  );
};
