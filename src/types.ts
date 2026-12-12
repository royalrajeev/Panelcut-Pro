export type PageSlug =
  | 'dashboard'
  | 'sales'
  | 'decor'
  | 'workshop'
  | 'employee'
  | 'customers'
  | 'support'
  | 'marketing'
  | 'design'
  | 'stoke-manager'
  | 'settings'
  | 'appointments';

export type TimeframeKey = 'today' | '7days' | 'month';
export type FlowYearKey = 'thisYear' | 'lastYear';
export type SplitTabKey = 'material' | 'service';
export type OrderStatus = 'Cutting' | 'Completed' | 'Edge Banding' | 'Waiting';

export interface SidebarItemConfig {
  id: PageSlug;
  label: string;
  badge?: number;
  visible: boolean;
  subLinks?: { label: string; hint?: string }[];
}

export interface CuttingOrder {
  id: string;
  title: string;
  client: string;
  date: string;
  time: string;
  sheets: number;
  amount: number;
  sawLine: string;
  status: OrderStatus;
}

export interface TopBoardDecor {
  id: string;
  name: string;
  sheets: number;
  revenue: number;
}

export interface AttentionItem {
  id: string;
  label: string;
  detail?: string;
  count: number;
  targetPage: PageSlug;
}

export interface ActivityItem {
  id: string;
  group: 'Today' | 'Yesterday';
  badge: string;
  badgeTone: 'dark' | 'blue' | 'slate';
  actor: string;
  title: string;
  detail: string;
  time: string;
}

export interface MonthlyFlowPoint {
  month: string;
  cutting: number;
  edgeBanding: number;
  sheets: number;
}

export interface SplitCategory {
  label: string;
  percent: number;
  amount: number;
  color: string;
}

export interface IntegratedPageLink {
  id: string;
  name: string;
  route: string;
  targetEndpoint: string;
  status: 'Active' | 'Draft';
  updatedAt: string;
}

export interface DashboardState {
  timeframe: TimeframeKey;
  dateRange: {
    start: string;
    end: string;
  };
  ordersFullWidth: boolean;
  flowYear: FlowYearKey;
  splitTab: SplitTabKey;
  vatIncluded: boolean;
  sidebarItems: SidebarItemConfig[];
  quotesConverted: number;
  quotesTotal: number;
  turnaroundHours: number;
  topDecors: TopBoardDecor[];
  orders: CuttingOrder[];
  attentionItems: AttentionItem[];
  recentActivity: ActivityItem[];
  integratedPages: IntegratedPageLink[];
  flowData: Record<FlowYearKey, MonthlyFlowPoint[]>;
  splitData: Record<SplitTabKey, { total: number; centerLabel: string; categories: SplitCategory[] }>;
}

export interface UndoSnapshot {
  id: string;
  label: string;
  timestamp: string;
  state: DashboardState;
}

export interface ModuleUndoStatus {
  slug: PageSlug;
  canUndo: boolean;
  undoCount: number;
}
