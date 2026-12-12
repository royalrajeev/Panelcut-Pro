import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  Globe,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Undo2,
  X,
} from 'lucide-react';
import { MODULE_REGISTRY } from '../data/defaultDashboard';
import { PageSlug } from '../types';

interface TopBarProps {
  activePage: PageSlug;
  activeLabel: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  vatIncluded: boolean;
  onToggleVat: () => void;
  onOpenIntegrate: () => void;
  canUndo: boolean;
  undoCount: number;
  undoTooltip: string;
  onUndo: () => void;
  onNavigateDashboard: () => void;
  onOpenMobileMenu: () => void;
  onViewFrontend: () => void;
  onSignOut: () => void;
  onDownloadGoDaddyZip: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  activeLabel,
  searchQuery,
  onSearchChange,
  vatIncluded,
  onToggleVat,
  onOpenIntegrate,
  canUndo,
  undoCount,
  undoTooltip,
  onUndo,
  onNavigateDashboard,
  onOpenMobileMenu,
  onViewFrontend,
  onSignOut,
  onDownloadGoDaddyZip,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  const subtitle =
    activePage === 'dashboard'
      ? 'DASHBOARD'
      : MODULE_REGISTRY[activePage]?.title || activeLabel;

  return (
    <header className="h-12 bg-white border-b border-[#E5E9F0] px-3 sm:px-4 flex items-center justify-between gap-2.5 sticky top-0 z-20 shrink-0">
      {/* Left: Mobile drawer trigger + Page Title + Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden p-1.5 rounded-lg border border-[#E5E9F0] text-[#475569] hover:bg-[#F8FAFC] cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
          <LayoutGrid className="w-3.5 h-3.5" />
        </div>

        <div className="min-w-0 leading-none">
          <h1 className="font-display text-[12.5px] sm:text-[13px] font-bold text-[#0F172A] tracking-tight truncate">
            {activeLabel}
          </h1>
          <div className="flex items-center gap-1 text-[10px] text-[#64748B] truncate mt-0.5">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="inline-flex items-center gap-1 hover:text-[#0F172A] transition cursor-pointer"
            >
              <Home className="w-2.5 h-2.5" />
              <span>Home</span>
            </button>
            <ChevronRight className="w-2.5 h-2.5 text-[#94A3B8]" />
            <span className="font-semibold text-[#334155] truncate">{subtitle}</span>
          </div>
        </div>
      </div>

      {/* Right: Search, Currency, Integrate Page, Undo, Admin pill */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden md:flex relative items-center w-52 lg:w-60">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search cut-lists, sheets..."
            className="w-full h-7.5 pl-7.5 pr-6 rounded-lg bg-[#F8FAFC] border border-[#E5E9F0] text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 text-[#94A3B8] hover:text-[#475569] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          ) : (
            <span className="absolute right-2 text-[9.5px] font-mono text-[#94A3B8] pointer-events-none">
              ⌘K
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleVat}
          title={
            vatIncluded
              ? 'Showing Inc. VAT (20%) — click to switch Ex. VAT'
              : 'Showing Ex. VAT GBP — click to include 20% VAT'
          }
          className="hidden sm:inline-flex items-center gap-1 h-7.5 px-2.5 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[11px] font-semibold text-[#334155] transition cursor-pointer whitespace-nowrap"
        >
          <span>£ GBP</span>
          {vatIncluded && <span className="text-[9.5px] font-mono text-[#2563EB]">+VAT</span>}
        </button>

        <button
          type="button"
          onClick={onOpenIntegrate}
          title="Integrate Page & GoDaddy Zip"
          className="inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F8FAFC] text-[11px] font-semibold text-[#334155] transition cursor-pointer whitespace-nowrap"
        >
          <Code2 className="w-3.5 h-3.5 text-[#64748B]" />
          <span className="hidden sm:inline">Integrate Page</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={undoTooltip}
          aria-label={undoTooltip}
          className={`inline-flex items-center gap-1 h-7.5 px-2.5 rounded-lg border text-[11px] font-semibold transition whitespace-nowrap ${
            canUndo
              ? 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] cursor-pointer'
              : 'border-[#E5E9F0] bg-[#F8FAFC] text-[#94A3B8] opacity-60 cursor-not-allowed'
          }`}
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Undo</span>
          {undoCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#0F172A] text-white font-mono text-[9.5px] leading-none tabular-nums">
              {undoCount}
            </span>
          )}
        </button>

        <div ref={profileMenuRef} className="relative pl-1.5 border-l border-[#E5E9F0]">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 hover:bg-[#F8FAFC] transition cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-[#0F172A] text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
              ADM
            </div>
            <div className="hidden xl:block text-left leading-tight">
              <div className="text-[11px] font-bold text-[#0F172A]">Admin</div>
              <div className="text-[9.5px] text-[#64748B]">Workshop</div>
            </div>
            <ChevronDown className="w-3 h-3 text-[#64748B] hidden sm:block" />
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-48 bg-white border border-[#E5E9F0] rounded-xl shadow-lg py-1 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onViewFrontend();
                }}
                className="w-full px-3 py-2 text-left text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2 transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#64748B]" />
                <span>View Public Website</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onDownloadGoDaddyZip();
                }}
                className="w-full px-3 py-2 text-left text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Download GoDaddy (.zip)</span>
              </button>
              <div className="my-1 border-t border-[#E5E9F0]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full px-3 py-2 text-left text-[12px] font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
