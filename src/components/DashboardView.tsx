import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Columns2,
  FileText,
  FolderKanban,
  Layers,
  Plus,
  RefreshCw,
  Ruler,
  Star,
  Store,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { TIMEFRAME_METRICS } from '../data/defaultDashboard';
import {
  CuttingOrder,
  DashboardState,
  FlowYearKey,
  OrderStatus,
  PageSlug,
  SplitTabKey,
  TimeframeKey,
} from '../types';

interface DashboardViewProps {
  state: DashboardState;
  searchQuery: string;
  onUpdateState: (next: DashboardState, actionLabel: string) => void;
  onNavigate: (page: PageSlug) => void;
  onOpenAddOrder: () => void;
  onOpenAddDecor: () => void;
  onOpenIntegrate: () => void;
}

function formatGBP(value: number, vatIncluded: boolean): string {
  const scaled = vatIncluded ? Math.round(value * 1.2) : Math.round(value);
  return `£${scaled.toLocaleString('en-GB')}`;
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  Cutting: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]',
  Completed: 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]',
  'Edge Banding': 'bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]',
  Waiting: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
};

const NEXT_STATUS: Record<OrderStatus, OrderStatus> = {
  Waiting: 'Cutting',
  Cutting: 'Edge Banding',
  'Edge Banding': 'Completed',
  Completed: 'Waiting',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  searchQuery,
  onUpdateState,
  onNavigate,
  onOpenAddOrder,
  onOpenAddDecor,
  onOpenIntegrate,
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [chartSeries, setChartSeries] = useState<'both' | 'cutting' | 'edgeBanding'>('both');

  const metrics = TIMEFRAME_METRICS[state.timeframe];
  const flowPoints = state.flowData[state.flowYear];
  const flowTotal = useMemo(
    () =>
      flowPoints.reduce(
        (sum, pt) =>
          sum +
          (chartSeries === 'cutting'
            ? pt.cutting
            : chartSeries === 'edgeBanding'
            ? pt.edgeBanding
            : pt.cutting + pt.edgeBanding),
        0
      ),
    [flowPoints, chartSeries]
  );

  const maxFlowValue = useMemo(() => {
    const vals = flowPoints.map((pt) =>
      chartSeries === 'cutting'
        ? pt.cutting
        : chartSeries === 'edgeBanding'
        ? pt.edgeBanding
        : pt.cutting + pt.edgeBanding
    );
    return Math.max(10000, ...vals);
  }, [flowPoints, chartSeries]);

  const splitCurrent = state.splitData[state.splitTab];
  const quotesPercent =
    state.quotesTotal > 0 ? Math.round((state.quotesConverted / state.quotesTotal) * 100) : 0;

  const top3Decors = useMemo(() => state.topDecors.slice(0, 3), [state.topDecors]);
  const top3TotalRevenue = useMemo(
    () => top3Decors.reduce((sum, d) => sum + d.revenue, 0),
    [top3Decors]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.orders;
    return state.orders.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.client.toLowerCase().includes(q) ||
        o.sawLine.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [state.orders, searchQuery]);

  const setTimeframe = (timeframe: TimeframeKey) => {
    if (timeframe === state.timeframe) return;
    onUpdateState({ ...state, timeframe }, `Switch timeframe to ${TIMEFRAME_METRICS[timeframe].label}`);
  };

  const setFlowYear = (flowYear: FlowYearKey) => {
    if (flowYear === state.flowYear) return;
    onUpdateState(
      { ...state, flowYear },
      `Switch flow chart to ${flowYear === 'thisYear' ? 'This year' : 'Last year'}`
    );
  };

  const setSplitTab = (splitTab: SplitTabKey) => {
    if (splitTab === state.splitTab) return;
    onUpdateState({ ...state, splitTab }, `Switch workshop split to ${splitTab}`);
  };

  const toggleOrdersFullWidth = () => {
    onUpdateState(
      { ...state, ordersFullWidth: !state.ordersFullWidth },
      state.ordersFullWidth ? 'Switch orders table to compact width' : 'Switch orders table to full width'
    );
  };

  const cycleOrderStatus = (order: CuttingOrder) => {
    const nextStatus = NEXT_STATUS[order.status];
    const nextOrders = state.orders.map((o) =>
      o.id === order.id ? { ...o, status: nextStatus } : o
    );
    const nextActivity = [
      {
        id: `act-${Date.now()}`,
        group: 'Today' as const,
        badge: 'ADM',
        badgeTone: 'dark' as const,
        actor: 'admin',
        title: `Updated ${order.id}`,
        detail: `${order.title} marked ${nextStatus}`,
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
      ...state.recentActivity,
    ].slice(0, 8);

    onUpdateState(
      { ...state, orders: nextOrders, recentActivity: nextActivity },
      `Change ${order.id} status to ${nextStatus}`
    );
  };

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  const renderOrdersTable = () => (
    <section className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden shadow-2xs">
      <div className="px-4 py-2.5 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-[13px] font-bold text-[#0F172A]">
            Recent cutting orders
          </h2>
          <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
            {filteredOrders.length} orders
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAddOrder}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#334155] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E9F0] transition cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add order</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sales')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#334155] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E9F0] transition cursor-pointer"
          >
            <span>View all</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#F1F5F9] text-[10.5px] font-semibold text-[#64748B] bg-[#FAFBFD]">
              <th className="py-2 px-4">Order</th>
              <th className="py-2 px-3">Date &amp; time</th>
              <th className="py-2 px-3">Sheets</th>
              <th className="py-2 px-3">Amount</th>
              <th className="py-2 px-3">Saw / Line</th>
              <th className="py-2 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9] text-[12px]">
            {filteredOrders.map((order) => (
              <tr key={order.id} className="hover:bg-[#F8FAFC]/80 transition">
                <td className="py-2 px-4">
                  <div className="font-semibold text-[#0F172A] leading-snug">{order.title}</div>
                  <div className="text-[10.5px] font-mono text-[#94A3B8]">
                    {order.id} · {order.client}
                  </div>
                </td>
                <td className="py-2 px-3 tabular-nums">
                  <div className="text-[#334155] font-medium leading-snug">{order.date}</div>
                  <div className="text-[10.5px] text-[#94A3B8]">{order.time}</div>
                </td>
                <td className="py-2 px-3 text-[#334155] font-medium tabular-nums">
                  {order.sheets} sheets
                </td>
                <td className="py-2 px-3 font-bold text-[#0F172A] tabular-nums">
                  {formatGBP(order.amount, state.vatIncluded)}
                </td>
                <td className="py-2 px-3 text-[#475569]">{order.sawLine}</td>
                <td className="py-2 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => cycleOrderStatus(order)}
                    title="Click to advance order status (supports Undo)"
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold cursor-pointer transition hover:opacity-85 ${STATUS_BADGE[order.status]}`}
                  >
                    {order.status}
                  </button>
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-[12px] text-[#64748B]">
                  No cutting orders match &ldquo;{searchQuery}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const groupedToday = state.recentActivity.filter((a) => a.group === 'Today');
  const groupedYesterday = state.recentActivity.filter((a) => a.group === 'Yesterday');

  return (
    <div className="p-3 sm:p-3.5 space-y-3">
      {/* Sub-toolbar: Timeframe + Date range + Orders layout toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-[#EDF1F6] border border-[#E5E9F0] rounded-lg p-0.5">
            {(['today', '7days', 'month'] as TimeframeKey[]).map((key) => {
              const active = state.timeframe === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTimeframe(key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#0F172A] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {TIMEFRAME_METRICS[key].label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDatePicker((v) => !v)}
              className="inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-lg bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] text-[11px] font-mono text-[#334155] transition cursor-pointer"
            >
              <Calendar className="w-3 h-3 text-[#64748B]" />
              <span>{formatShortDate(state.dateRange.start)}</span>
              <span className="text-[#94A3B8]">→</span>
              <span>{formatShortDate(state.dateRange.end)}</span>
              <Calendar className="w-3 h-3 text-[#64748B]" />
            </button>

            {showDatePicker && (
              <div className="absolute left-0 mt-1 z-30 bg-white border border-[#E5E9F0] rounded-xl shadow-lg p-3 w-64 space-y-2">
                <div className="text-[11px] font-bold text-[#0F172A]">Custom Date Window</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#64748B] mb-0.5">Start</label>
                    <input
                      type="date"
                      value={state.dateRange.start}
                      onChange={(e) =>
                        onUpdateState(
                          { ...state, dateRange: { ...state.dateRange, start: e.target.value } },
                          'Update start date'
                        )
                      }
                      className="w-full h-7.5 px-2 rounded-lg border border-[#CBD5E1] text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#64748B] mb-0.5">End</label>
                    <input
                      type="date"
                      value={state.dateRange.end}
                      onChange={(e) =>
                        onUpdateState(
                          { ...state, dateRange: { ...state.dateRange, end: e.target.value } },
                          'Update end date'
                        )
                      }
                      className="w-full h-7.5 px-2 rounded-lg border border-[#CBD5E1] text-[11px]"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDatePicker(false)}
                    className="px-2.5 py-1 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleOrdersFullWidth}
          className="inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-lg bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] text-[11px] font-medium text-[#334155] transition cursor-pointer"
        >
          <Columns2 className="w-3.5 h-3.5 text-[#64748B]" />
          <span>
            Orders: {state.ordersFullWidth ? 'Full Width (Active)' : 'Compact Grid'}
          </span>
        </button>
      </div>

      {/* Main 3-Column Bento Grid with tightened gaps */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* LEFT COLUMN */}
        <div className="xl:col-span-3 flex flex-col gap-3">
          {/* Dark Revenue Hero Card */}
          <div className="bg-[#0F172A] text-white rounded-xl p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <Store className="w-4 h-4 text-white" />
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-medium text-slate-300">
                {metrics.label}
              </span>
            </div>

            <div className="font-display text-[13.5px] font-semibold text-white">
              Panel Cutting Workshop
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Net cutting &amp; edge revenue {state.vatIncluded ? '(Inc. VAT)' : ''}
            </div>

            <div className="flex items-center gap-2 mt-1.5">
              <span className="font-display text-[26px] font-bold tracking-tight tabular-nums leading-none">
                {formatGBP(metrics.revenue, state.vatIncluded)}
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3" />
                {metrics.delta}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 mt-3 border-t border-white/10">
              <div>
                <div className="text-[10px] text-slate-400">Sheets cut</div>
                <div className="text-[12.5px] font-bold tabular-nums mt-0.5">{metrics.sheetsCut}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Active jobs</div>
                <div className="text-[12.5px] font-bold tabular-nums mt-0.5">{metrics.activeJobs}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Edge (m)</div>
                <div className="text-[12.5px] font-bold tabular-nums mt-0.5">
                  {metrics.edgeMeters.toLocaleString('en-GB')}
                </div>
              </div>
            </div>
          </div>

          {/* 4 Quick Action Buttons */}
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={onOpenAddOrder}
              className="bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#0F172A]" />
              <span className="text-[10px] font-medium text-[#334155] text-center leading-tight">
                New Cut Job
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('workshop')}
              className="bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 text-[#0F172A]" />
              <span className="text-[10px] font-medium text-[#334155] text-center leading-tight">
                2D Nesting
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('workshop')}
              className="bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#0F172A]" />
              <span className="text-[10px] font-medium text-[#334155] text-center leading-tight">
                Workshop Mgr
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenIntegrate}
              className="bg-white border border-[#E5E9F0] hover:border-[#CBD5E1] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[#0F172A]" />
              <span className="text-[10px] font-medium text-[#334155] text-center leading-tight">
                Frontend Link
              </span>
            </button>
          </div>

          {/* Quotes converted to jobs */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[12px] font-bold text-[#0F172A]">Quotes converted to jobs</h3>
              <button
                type="button"
                onClick={() => onNavigate('sales')}
                aria-label="View quotes in Sales"
                className="w-5.5 h-5.5 rounded-full border border-[#E5E9F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-baseline justify-between text-[11px] mb-1.5">
              <div>
                <span className="font-bold text-[#0F172A] tabular-nums">{state.quotesConverted}</span>{' '}
                <span className="text-[#64748B]">converted of {state.quotesTotal} quotes</span>
              </div>
              <span className="font-bold text-[#0F172A] tabular-nums">{quotesPercent}%</span>
            </div>

            <div className="h-1.5 w-full bg-[#EFF6FF] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, quotesPercent)}%` }}
              />
            </div>

            <div className="text-[10.5px] text-[#64748B] mt-2">
              Avg. quote-to-saw turnaround: {state.turnaroundHours} hrs
            </div>
          </div>

          {/* Top board decors */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-bold text-[#0F172A]">Top board decors</h3>
              <button
                type="button"
                onClick={onOpenAddDecor}
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#334155] hover:text-[#0F172A] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add decor</span>
              </button>
            </div>
            <div className="text-[10.5px] text-[#64748B] mt-0.5">From the top three boards</div>

            <div className="font-display text-[20px] font-bold text-[#0F172A] tabular-nums mt-1.5 mb-2.5">
              {formatGBP(top3TotalRevenue, state.vatIncluded)}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9]">
              {top3Decors.map((decor, index) => (
                <div
                  key={decor.id}
                  onClick={() => onNavigate('decor')}
                  className="flex items-center justify-between gap-2 text-[11px] py-0.5 cursor-pointer hover:text-[#2563EB] transition"
                >
                  <span className="text-[#334155] truncate">
                    <span className="text-[#94A3B8] font-mono mr-1.5">{index + 1}.</span>
                    {decor.name}
                  </span>
                  <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
                    {decor.sheets} shts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN */}
        <div className="xl:col-span-6 flex flex-col gap-3">
          {/* 3 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <div className="w-7.5 h-7.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sales')}
                  aria-label="Open Sales"
                  className="w-5.5 h-5.5 rounded-full border border-[#E5E9F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="text-[10.5px] font-semibold text-[#16A34A] tabular-nums">
                ↗ {metrics.cutListsDelta}
              </div>
              <div className="font-display text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5 leading-tight">
                {metrics.cutListsPaid}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Cut-lists paid</div>
            </div>

            <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <div className="w-7.5 h-7.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Layers className="w-3.5 h-3.5" />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('workshop')}
                  aria-label="Open Workshop"
                  className="w-5.5 h-5.5 rounded-full border border-[#E5E9F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="text-[10.5px] font-semibold text-[#16A34A] tabular-nums">
                ↗ {metrics.sheetsDelta}
              </div>
              <div className="font-display text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5 leading-tight">
                {metrics.sheetsNested}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Sheets nested</div>
            </div>

            <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <div className="w-7.5 h-7.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <RefreshCw className="w-3.5 h-3.5" />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('stoke-manager')}
                  aria-label="Open Stoke Manager"
                  className="w-5.5 h-5.5 rounded-full border border-[#E5E9F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="text-[10.5px] font-semibold text-[#EF4444] tabular-nums">
                ↘ {metrics.wasteDelta}
              </div>
              <div className="font-display text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5 leading-tight">
                {metrics.wasteRate}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Offcut waste / remakes</div>
            </div>
          </div>

          {/* Cutting flow bar chart */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-4 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div>
                <h2 className="font-display text-[13px] font-bold text-[#0F172A]">Cutting flow</h2>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Cut-to-size &amp; edge banding revenue · {state.flowYear === 'thisYear' ? '2026' : '2025'}
                </p>
                <div className="font-display text-[24px] font-bold text-[#0F172A] tabular-nums mt-1">
                  {formatGBP(flowTotal, state.vatIncluded)}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="inline-flex items-center bg-[#F1F5F9] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setFlowYear('thisYear')}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition cursor-pointer ${
                      state.flowYear === 'thisYear'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    This year
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlowYear('lastYear')}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition cursor-pointer ${
                      state.flowYear === 'lastYear'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Last year
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() =>
                      setChartSeries((s) => (s === 'cutting' ? 'both' : 'cutting'))
                    }
                    className={`inline-flex items-center gap-1 cursor-pointer transition ${
                      chartSeries === 'edgeBanding' ? 'opacity-40' : 'text-[#334155] font-medium'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#0F172A]" />
                    <span>Cutting</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setChartSeries((s) => (s === 'edgeBanding' ? 'both' : 'edgeBanding'))
                    }
                    className={`inline-flex items-center gap-1 cursor-pointer transition ${
                      chartSeries === 'cutting' ? 'opacity-40' : 'text-[#64748B] font-medium'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
                    <span>Edge Banding</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 12-Month Bar Plot */}
            <div className="relative mt-4 pt-3">
              <div className="absolute inset-x-0 top-3 bottom-6 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2, 3].map((line) => (
                  <div key={line} className="w-full border-t border-dashed border-[#E2E8F0]" />
                ))}
              </div>

              <div className="relative h-52 flex items-end justify-between gap-1.5 sm:gap-2.5 px-1">
                {flowPoints.map((pt, idx) => {
                  const val =
                    chartSeries === 'cutting'
                      ? pt.cutting
                      : chartSeries === 'edgeBanding'
                      ? pt.edgeBanding
                      : pt.cutting + pt.edgeBanding;
                  const heightPercent = Math.max(8, Math.round((val / maxFlowValue) * 100));
                  const edgePortion =
                    chartSeries === 'both' ? Math.round((pt.edgeBanding / val) * 100) : 0;
                  const isHovered = hoveredMonthIdx === idx;

                  return (
                    <div
                      key={pt.month}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      className="flex-1 flex flex-col items-center h-full justify-end group relative"
                    >
                      {isHovered && (
                        <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-20 bg-[#0F172A] text-white rounded-lg px-2 py-1 text-[10px] whitespace-nowrap shadow-lg pointer-events-none">
                          <div className="font-bold">
                            {pt.month}: {formatGBP(val, state.vatIncluded)}
                          </div>
                          <div className="text-slate-300 font-mono">{pt.sheets} sheets</div>
                        </div>
                      )}

                      <div
                        className="w-full max-w-[18px] sm:max-w-[20px] rounded-t-md bg-[#0F172A] group-hover:bg-[#2563EB] transition-all duration-200 overflow-hidden flex flex-col"
                        style={{ height: `${heightPercent}%` }}
                      >
                        {chartSeries === 'both' && edgePortion > 0 && (
                          <div
                            className="w-full bg-[#334155]/45 group-hover:bg-[#60A5FA]/50"
                            style={{ height: `${edgePortion}%` }}
                          />
                        )}
                      </div>

                      <span className="mt-1.5 text-[10px] font-medium text-[#64748B]">
                        {pt.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {!state.ordersFullWidth && renderOrdersTable()}
        </div>

        {/* RIGHT COLUMN */}
        <div className="xl:col-span-3 flex flex-col gap-3">
          {/* Workshop split */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[12px] font-bold text-[#0F172A]">Workshop split</h3>
              <span className="text-[10.5px] text-[#64748B]">{metrics.label}</span>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#F4F6F9] border border-[#E5E9F0] rounded-lg p-0.5 mb-3">
              <button
                type="button"
                onClick={() => setSplitTab('material')}
                className={`rounded-md py-1 px-2 text-center transition cursor-pointer ${
                  state.splitTab === 'material'
                    ? 'bg-white shadow-2xs text-[#0F172A]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <div className="text-[10.5px] font-semibold">Material</div>
                <div className="text-[10px] font-mono tabular-nums text-[#64748B]">
                  {formatGBP(state.splitData.material.total, state.vatIncluded)}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSplitTab('service')}
                className={`rounded-md py-1 px-2 text-center transition cursor-pointer ${
                  state.splitTab === 'service'
                    ? 'bg-white shadow-2xs text-[#0F172A]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <div className="text-[10.5px] font-semibold">Service</div>
                <div className="text-[10px] font-mono tabular-nums text-[#64748B]">
                  {formatGBP(state.splitData.service.total, state.vatIncluded)}
                </div>
              </button>
            </div>

            {/* SVG Donut Ring */}
            <div className="flex justify-center my-1.5">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
                  {splitCurrent.categories.map((cat) => {
                    const dashLength = (cat.percent / 100) * circumference;
                    const dashOffset = -((cumulativePercent / 100) * circumference);
                    cumulativePercent += cat.percent;
                    return (
                      <circle
                        key={cat.label}
                        cx="66"
                        cy="66"
                        r={radius}
                        fill="transparent"
                        stroke={cat.color}
                        strokeWidth="14"
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[9.5px] text-[#64748B]">{splitCurrent.centerLabel}</span>
                  <span className="font-display text-[14px] font-bold text-[#0F172A] tabular-nums">
                    {formatGBP(splitCurrent.total, state.vatIncluded)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 mt-2.5 pt-2.5 border-t border-[#F1F5F9]">
              {splitCurrent.categories.map((cat) => (
                <div key={cat.label} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5 text-[#475569] min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">
                      {cat.label} ({cat.percent}%)
                    </span>
                  </span>
                  <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
                    {formatGBP(cat.amount, state.vatIncluded)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Needs attention */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
            <h3 className="text-[12px] font-bold text-[#0F172A] mb-2">Needs attention</h3>
            <div className="space-y-1.5">
              {state.attentionItems.map((item, idx) => {
                const Icon = idx === 0 ? ClipboardCheck : idx === 1 ? Timer : Star;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.targetPage)}
                    className="w-full flex items-center justify-between gap-2 border border-[#E5E9F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg px-2.5 py-2 text-left transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span className="text-[11px] font-medium text-[#334155] truncate">
                        {item.label}
                        {item.detail && (
                          <span className="text-[10px] text-[#94A3B8] ml-1">{item.detail}</span>
                        )}
                      </span>
                    </span>
                    <span className="text-[11.5px] font-bold text-[#0F172A] tabular-nums shrink-0">
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent activity */}
          <div className="bg-white border border-[#E5E9F0] rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[12px] font-bold text-[#0F172A]">Recent activity</h3>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open Activity Logs in Settings"
                className="w-5.5 h-5.5 rounded-full border border-[#E5E9F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {groupedToday.length > 0 && (
              <div className="mb-2.5">
                <div className="text-[10px] font-semibold text-[#94A3B8] mb-1.5">Today</div>
                <div className="space-y-2">
                  {groupedToday.map((act) => (
                    <div key={act.id} className="flex items-start gap-2">
                      <span
                        className={`w-5.5 h-5.5 rounded-full text-[8.5px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          act.badgeTone === 'dark'
                            ? 'bg-[#0F172A] text-white'
                            : act.badgeTone === 'blue'
                            ? 'bg-[#EFF6FF] text-[#2563EB]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {act.badge}
                      </span>
                      <div className="min-w-0 leading-snug">
                        <div className="text-[11px] text-[#0F172A] truncate">
                          <span className="font-bold">{act.actor}</span>{' '}
                          <span className="text-[#475569]">{act.title}</span>
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate">
                          {act.detail} · {act.time}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {groupedYesterday.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-[#94A3B8] mb-1.5">Yesterday</div>
                <div className="space-y-2">
                  {groupedYesterday.map((act) => (
                    <div key={act.id} className="flex items-start gap-2">
                      <span
                        className={`w-5.5 h-5.5 rounded-full text-[8.5px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          act.badgeTone === 'dark'
                            ? 'bg-[#0F172A] text-white'
                            : act.badgeTone === 'blue'
                            ? 'bg-[#EFF6FF] text-[#2563EB]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {act.badge}
                      </span>
                      <div className="min-w-0 leading-snug">
                        <div className="text-[11px] text-[#0F172A] truncate">
                          <span className="font-bold">{act.actor}</span>{' '}
                          <span className="text-[#475569]">{act.title}</span>
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate">
                          {act.detail} · {act.time}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.recentActivity.length === 0 && (
              <div className="py-3 text-center text-[11px] text-[#64748B] flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>All caught up</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-Width Recent Cutting Orders Table */}
      {state.ordersFullWidth && renderOrdersTable()}
    </div>
  );
};
