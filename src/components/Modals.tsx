import React, { useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Plus, RotateCcw, X } from 'lucide-react';
import {
  CuttingOrder,
  IntegratedPageLink,
  OrderStatus,
  SidebarItemConfig,
  TopBoardDecor,
} from '../types';

/* ------------------------------------------------------------------ */
/* Add Cutting Order / Cut Job Modal                                  */
/* ------------------------------------------------------------------ */
interface AddOrderModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (order: Omit<CuttingOrder, 'id' | 'date' | 'time'>) => void;
}

export const AddOrderModal: React.FC<AddOrderModalProps> = ({ open, onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [sheets, setSheets] = useState('14');
  const [amount, setAmount] = useState('1980');
  const [sawLine, setSawLine] = useState('Beam Saw #1');
  const [status, setStatus] = useState<OrderStatus>('Cutting');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      client: client.trim() || 'Trade Client',
      sheets: Math.max(1, Number(sheets) || 1),
      amount: Math.max(0, Number(amount) || 0),
      sawLine,
      status,
    });
    setTitle('');
    setClient('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0F172A]">New Cutting Order</h2>
            <p className="text-[11.5px] text-[#64748B]">
              Adds a workshop job to recent cutting orders (supports Undo).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
              Job / Project Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chelsea Shaker Kitchen Panels"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Client / Trade Account
              </label>
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="e.g. Apex Joinery"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Saw / Line
              </label>
              <select
                value={sawLine}
                onChange={(e) => setSawLine(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-[13px] bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option>Beam Saw #1</option>
                <option>CNC Nesting #2</option>
                <option>Edge Bander Pro</option>
                <option>Manual / Saw #2</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Sheets
              </label>
              <input
                type="number"
                min={1}
                value={sheets}
                onChange={(e) => setSheets(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Amount (£)
              </label>
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full h-9 px-2 rounded-lg border border-[#CBD5E1] text-[12.5px] bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Cutting">Cutting</option>
                <option value="Edge Banding">Edge Banding</option>
                <option value="Waiting">Waiting</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#E2E8F0] text-[12.5px] font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              Add Cut Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Add Top Board Decor Modal                                          */
/* ------------------------------------------------------------------ */
interface AddDecorModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (decor: Omit<TopBoardDecor, 'id'>) => void;
}

export const AddDecorModal: React.FC<AddDecorModalProps> = ({ open, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [sheets, setSheets] = useState('64');
  const [revenue, setRevenue] = useState('4200');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      sheets: Math.max(1, Number(sheets) || 1),
      revenue: Math.max(0, Number(revenue) || 0),
    });
    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0F172A]">Add Top Board Decor</h2>
            <p className="text-[11.5px] text-[#64748B]">
              Feature a board material on the workshop summary.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
              Board / Decor Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 18mm Egger Cashmere U702"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Sheets Cut
              </label>
              <input
                type="number"
                min={1}
                value={sheets}
                onChange={(e) => setSheets(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#334155] mb-1">
                Revenue (£)
              </label>
              <input
                type="number"
                min={0}
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-[13px] font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#E2E8F0] text-[12.5px] font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              Add Decor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Integrate Frontend Page & Backend API Modal                        */
/* ------------------------------------------------------------------ */
interface IntegratePageModalProps {
  open: boolean;
  onClose: () => void;
  links: IntegratedPageLink[];
  onAddLink: (link: Omit<IntegratedPageLink, 'id' | 'updatedAt'>) => void;
  onToggleStatus: (id: string) => void;
  onDownloadGoDaddyZip?: () => Promise<void>;
}

export const IntegratePageModal: React.FC<IntegratePageModalProps> = ({
  open,
  onClose,
  links,
  onAddLink,
  onToggleStatus,
  onDownloadGoDaddyZip,
}) => {
  const [name, setName] = useState('');
  const [route, setRoute] = useState('/quote-builder');
  const [endpoint, setEndpoint] = useState('/api/frontend-manifest');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddLink({
      name: name.trim(),
      route: route.trim() || '/',
      targetEndpoint: endpoint.trim() || '/api/frontend-manifest',
      status: 'Active',
    });
    setName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0F172A]">
              Frontend Integration &amp; Backend Endpoints
            </h2>
            <p className="text-[11.5px] text-[#64748B]">
              Connect your upcoming customer storefront directly to this admin backend.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {onDownloadGoDaddyZip && (
            <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-[#0F172A]">
                  GoDaddy Node.js Deployment Package
                </div>
                <div className="text-[11px] text-[#475569] truncate">
                  Ready-to-upload <span className="font-mono">panelcut-pro-godaddy.zip</span> for &ldquo;Upload a zip&rdquo;
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onDownloadGoDaddyZip()}
                className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11.5px] font-semibold shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .zip</span>
              </button>
            </div>
          )}

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Live Backend JSON Endpoints
            </div>
            {[
              { label: 'Frontend Storefront Manifest', path: '/api/frontend-manifest' },
              { label: 'Admin Dashboard State & Orders', path: '/api/dashboard' },
              { label: 'Backend Undo Endpoint', path: '/api/dashboard/undo' },
            ].map((ep) => (
              <div
                key={ep.path}
                className="flex items-center justify-between gap-2 bg-white border border-[#E5E9F0] rounded-lg px-3 py-2"
              >
                <div>
                  <div className="text-[12px] font-semibold text-[#0F172A]">{ep.label}</div>
                  <div className="text-[11px] font-mono text-[#2563EB]">{ep.path}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(ep.path, ep.path)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E8F0] text-[11px] font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  {copiedKey === ep.path ? (
                    <>
                      <Check className="w-3 h-3 text-[#16A34A]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[12px] font-bold text-[#0F172A] mb-2">
              Linked Frontend Routes ({links.length})
            </div>
            <div className="space-y-2">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between gap-3 border border-[#E5E9F0] rounded-xl px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                      {link.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] truncate">
                      {link.route} → {link.targetEndpoint}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleStatus(link.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      link.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {link.status}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E5E9F0] pt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Frontend page name"
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-[12.5px] focus:outline-none focus:border-[#2563EB]"
            />
            <input
              type="text"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              placeholder="/frontend-route"
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-[12.5px] font-mono focus:outline-none focus:border-[#2563EB]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="/api/..."
                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-[12px] font-mono focus:outline-none focus:border-[#2563EB]"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Link</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Edit Sidebar Menu Modal                                            */
/* ------------------------------------------------------------------ */
interface EditSidebarModalProps {
  open: boolean;
  onClose: () => void;
  items: SidebarItemConfig[];
  onSave: (items: SidebarItemConfig[]) => void;
  onResetDefaults: () => void;
}

export const EditSidebarModal: React.FC<EditSidebarModalProps> = ({
  open,
  onClose,
  items,
  onSave,
  onResetDefaults,
}) => {
  const [draft, setDraft] = useState<SidebarItemConfig[]>(items);

  React.useEffect(() => {
    if (open) setDraft(items);
  }, [open, items]);

  if (!open) return null;

  const updateItem = (idx: number, patch: Partial<SidebarItemConfig>) => {
    setDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0F172A]">Edit Sidebar Pages</h2>
            <p className="text-[11.5px] text-[#64748B]">
              Rename or toggle visibility of navigation items.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {draft.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5 border border-[#E5E9F0] rounded-xl px-3 py-2"
            >
              <input
                type="text"
                value={item.label}
                onChange={(e) => updateItem(idx, { label: e.target.value })}
                className="flex-1 h-8 px-2.5 rounded-lg border border-[#E2E8F0] text-[12px] font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
              <button
                type="button"
                disabled={item.id === 'dashboard'}
                onClick={() => updateItem(idx, { visible: !item.visible })}
                className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  item.visible
                    ? 'border-[#E2E8F0] text-[#0F172A] bg-white hover:bg-[#F8FAFC]'
                    : 'border-amber-200 text-amber-700 bg-amber-50'
                }`}
                title={item.visible ? 'Visible' : 'Hidden'}
              >
                {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E5E9F0] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E2E8F0] text-[12px] font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] text-[12px] font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="h-9 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12px] font-semibold cursor-pointer"
            >
              Save Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
