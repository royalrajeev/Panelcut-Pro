import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { DEFAULT_DASHBOARD_STATE, MODULE_REGISTRY } from './src/data/defaultDashboard';
import { CuttingOrder, DashboardState, UndoSnapshot } from './src/types';

const RAW_PORT = process.env.PORT;
const PORT: number | string =
  RAW_PORT && /^\d+$/.test(RAW_PORT) ? Number(RAW_PORT) : RAW_PORT || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'backend-store.json');

// Session HMAC signing key (server-side only, ephemeral random fallback in memory)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Default salted scrypt hash for initial workshop admin account (overridden if process.env.ADMIN_PASSWORD is set)
const DEFAULT_ADMIN_SCRYPT =
  '24e8930ff0ed613c00a6af8c2b2d3688:01a0104996f9ec937a447b5a9d09157fee1051b67803d0d341cccec89c785c2f7cfa9349f5c7a0f177316252c2e61766d64d127efe20a42b27048f7a6224b11b';

interface PersistedBackendStore {
  dashboard: DashboardState;
  undoStack: UndoSnapshot[];
  syncedModules: Record<string, unknown>;
}

function ensureStoreDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): PersistedBackendStore {
  ensureStoreDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as PersistedBackendStore;
      if (parsed && parsed.dashboard) {
        return {
          dashboard: parsed.dashboard,
          undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
          syncedModules: parsed.syncedModules || {},
        };
      }
    } catch {
      // Fallback cleanly to default store on parse failure
    }
  }
  const initial: PersistedBackendStore = {
    dashboard: structuredClone(DEFAULT_DASHBOARD_STATE),
    undoStack: [],
    syncedModules: {},
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: PersistedBackendStore): void {
  ensureStoreDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyAdminCredentials(usernameRaw: string, passwordRaw: string): boolean {
  const username = usernameRaw.trim().toLowerCase();
  const configuredUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const matchesUsername = username === configuredUser || username === 'admin@panelcraft.co.uk';
  if (!matchesUsername) return false;

  const envPassword = process.env.ADMIN_PASSWORD;
  if (envPassword && envPassword.length > 0) {
    const a = Buffer.from(passwordRaw, 'utf8');
    const b = Buffer.from(envPassword, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  return verifyScryptPassword(passwordRaw, DEFAULT_ADMIN_SCRYPT);
}

interface SessionPayload {
  username: string;
  role: 'admin';
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || parsed.role !== 'admin' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  (req as express.Request & { adminSession?: SessionPayload }).adminSession = session;
  next();
}

const ENV_GUARD_HEAD = `
<script id="panelcut-env-guard">
(function() {
  try {
    var desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && desc.configurable && desc.get && !desc.set) {
      Object.defineProperty(window, 'fetch', {
        get: desc.get,
        set: function() {},
        enumerable: desc.enumerable,
        configurable: true
      });
    }
  } catch (_) {}

  window.addEventListener('error', function(event) {
    var file = event && event.filename ? String(event.filename) : '';
    var stack = event && event.error && typeof event.error.stack === 'string' ? event.error.stack : '';
    if (
      file.indexOf('chrome-extension://') === 0 ||
      file.indexOf('moz-extension://') === 0 ||
      stack.indexOf('chrome-extension://') !== -1 ||
      stack.indexOf('moz-extension://') !== -1
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
})();
</script>
`;

const UNIFIED_FONTS_HEAD = `
${ENV_GUARD_HEAD}
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
`;

function buildModuleBridgeScript(slug: string): string {
  return `
<style id="panelcut-unified-theme">
  @media screen {
    html, body, button, input, select, textarea {
      font-family: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    html, body {
      background-color: #F4F6F9 !important;
      color: #0F172A;
    }

    h1, h2, h3, h4, .font-display {
      font-family: "Plus Jakarta Sans", "DM Sans", sans-serif !important;
      letter-spacing: -0.015em;
    }

    .font-mono, code, pre, .tabular-nums {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace !important;
      font-variant-numeric: tabular-nums;
    }

    table th, table td {
      font-variant-numeric: tabular-nums;
    }

    body > header,
    body > div > header {
      border-color: #E5E9F0 !important;
    }

    body > header.pt-3,
    body > header.sm\\:pt-4 {
      padding: 0.625rem 0.75rem 0 !important;
    }

    body > header > div {
      padding-top: 0.5rem !important;
      padding-bottom: 0.5rem !important;
      padding-left: 0.875rem !important;
      padding-right: 0.875rem !important;
      gap: 0.5rem !important;
    }

    body > header > div.rounded-\\[16px\\] {
      border-radius: 0.75rem !important;
      border-color: #E5E9F0 !important;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
    }

    body > div > header .h-16 {
      height: 3rem !important;
    }

    @media (min-width: 1024px) {
      body aside#sidebar-drawer.lg\\:sticky {
        top: 3rem !important;
        height: calc(100vh - 3rem) !important;
      }
    }

    body main,
    body #workspace-main {
      padding: 0.75rem !important;
    }

    body main > div.flex {
      gap: 0.75rem !important;
    }

    body main .gap-6,
    body main .gap-5 {
      gap: 0.75rem !important;
    }

    body main .gap-4 {
      gap: 0.625rem !important;
    }

    body main .gap-3\\.5 {
      gap: 0.5rem !important;
    }

    body main .space-y-6 > :not([hidden]) ~ :not([hidden]),
    body main .space-y-5 > :not([hidden]) ~ :not([hidden]) {
      margin-top: 0.75rem !important;
    }

    body main .space-y-4 > :not([hidden]) ~ :not([hidden]) {
      margin-top: 0.5rem !important;
    }

    body main .rounded-2xl,
    body main .rounded-\\[16px\\] {
      border-radius: 0.75rem !important;
    }

    body main .rounded-2xl.p-6,
    body main .rounded-2xl.p-5,
    body main .rounded-\\[16px\\].p-6,
    body main .rounded-\\[16px\\].p-5,
    body main .rounded-xl.p-5,
    body main .rounded-xl.p-6 {
      padding: 0.875rem !important;
    }

    body main .rounded-2xl.p-4,
    body main .rounded-xl.p-4 {
      padding: 0.75rem !important;
    }

    .shadow-card,
    .shadow-sm {
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
    }

    .border-slate-200,
    .border-\\[\\#E2E8F0\\],
    .border-\\[\\#E5E9F0\\] {
      border-color: #E5E9F0 !important;
    }

    body aside {
      border-color: #E5E9F0 !important;
    }

    body aside .p-4,
    body aside .p-3\\.5 {
      padding: 0.5rem !important;
    }

    body aside nav > :not([hidden]) ~ :not([hidden]),
    body aside ul > :not([hidden]) ~ :not([hidden]),
    body aside .space-y-1 > :not([hidden]) ~ :not([hidden]),
    body aside .space-y-1\\.5 > :not([hidden]) ~ :not([hidden]),
    body aside .space-y-2 > :not([hidden]) ~ :not([hidden]) {
      margin-top: 0.125rem !important;
    }

    body aside nav button,
    body aside nav a,
    body aside ul button,
    body aside ul a {
      padding-top: 0.375rem !important;
      padding-bottom: 0.375rem !important;
      border-radius: 0.5rem !important;
    }

    body main table th {
      padding-top: 0.5rem !important;
      padding-bottom: 0.5rem !important;
      font-size: 10.5px !important;
    }

    body main table td {
      padding-top: 0.5rem !important;
      padding-bottom: 0.5rem !important;
    }

    ::-webkit-scrollbar {
      width: 5px !important;
      height: 5px !important;
    }
    ::-webkit-scrollbar-track {
      background: transparent !important;
    }
    ::-webkit-scrollbar-thumb {
      background: #CBD5E1 !important;
      border-radius: 9999px !important;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #94A3B8 !important;
    }
  }
</style>
<script id="panelcut-shell-bridge">
(function() {
  var SLUG = ${JSON.stringify(slug)};
  var UNDO_BTN_SELECTORS = [
    '#undoActionBtn',
    '#undoBtn',
    '#btnHeaderUndo',
    '#btnUndoAction',
    '#btnUndoCrmAction',
    '#btnUndoSocialAction',
    '#btnUndoSupportAction',
    '#undo-history-btn'
  ];
  var COUNT_SELECTORS = [
    '#undoStackCount',
    '#undoCount',
    '#undoCountBadge',
    '#undoCrmBadge',
    '#undoSocialBadge',
    '#undoSupportBadge',
    '#undo-count-pill'
  ];
  var SEARCH_SELECTORS = [
    'input[type="search"]',
    '#searchInput',
    '#searchOrders',
    '#searchStockInput',
    '#crmSearchInput',
    '#supportSearchInput',
    '#empSearchInput',
    '#pageSearchInput',
    '#globalSearch'
  ];

  function findUndoButton() {
    for (var i = 0; i < UNDO_BTN_SELECTORS.length; i++) {
      var el = document.querySelector(UNDO_BTN_SELECTORS[i]);
      if (el) return el;
    }
    return null;
  }

  function readUndoState() {
    var btn = findUndoButton();
    var canUndo = btn ? !btn.disabled && !btn.hasAttribute('disabled') : false;
    var count = 0;
    for (var i = 0; i < COUNT_SELECTORS.length; i++) {
      var cEl = document.querySelector(COUNT_SELECTORS[i]);
      if (cEl && cEl.textContent) {
        var parsed = parseInt(cEl.textContent.replace(/[^0-9]/g, ''), 10);
        if (!isNaN(parsed)) {
          count = parsed;
          break;
        }
      }
    }
    if (canUndo && count === 0) count = 1;
    try {
      window.parent.postMessage({
        type: 'PANELCUT_MODULE_UNDO_STATE',
        slug: SLUG,
        canUndo: canUndo,
        undoCount: count
      }, '*');
    } catch (e) {}
  }

  function triggerModuleUndo() {
    var btn = findUndoButton();
    if (btn && !btn.disabled) {
      btn.click();
      setTimeout(readUndoState, 60);
      return true;
    }
    var evt = new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true });
    document.dispatchEvent(evt);
    setTimeout(readUndoState, 60);
    return false;
  }

  window.addEventListener('message', function(event) {
    var data = event && event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'PANELCUT_TRIGGER_UNDO') {
      triggerModuleUndo();
    } else if (data.type === 'PANELCUT_REQUEST_UNDO_STATE') {
      readUndoState();
    } else if (data.type === 'PANELCUT_SEARCH_QUERY') {
      for (var i = 0; i < SEARCH_SELECTORS.length; i++) {
        var inp = document.querySelector(SEARCH_SELECTORS[i]);
        if (inp) {
          inp.value = data.query || '';
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          break;
        }
      }
    }
  });

  function initObserver() {
    readUndoState();
    var observer = new MutationObserver(function() {
      readUndoState();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['disabled', 'class']
    });
    document.addEventListener('click', function() { setTimeout(readUndoState, 50); }, true);
    document.addEventListener('change', function() { setTimeout(readUndoState, 50); }, true);
    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        setTimeout(readUndoState, 60);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }
})();
</script>
`;
}

// Non-visual bridge script injected into /frontend.html so admin sign-in (username: admin)
// and storefront checkout orders sync directly with the backend with ZERO design changes.
const FRONTEND_BRIDGE_SCRIPT = `
<script id="panelcut-frontend-bridge">
(function() {
  // Allow entering username "admin" as well as customer email in Sign In form without changing visual design
  var emailInput = document.getElementById('signin-email');
  if (emailInput) {
    emailInput.setAttribute('type', 'text');
    emailInput.setAttribute('autocomplete', 'username');
  }

  var origSignIn = window.handleAccountSignIn;
  window.handleAccountSignIn = async function(e) {
    if (e && e.preventDefault) e.preventDefault();
    var userVal = (document.getElementById('signin-email') && document.getElementById('signin-email').value || '').trim();
    var passVal = (document.getElementById('signin-password') && document.getElementById('signin-password').value) || '';

    if (userVal.toLowerCase() === 'admin' || userVal.toLowerCase() === 'admin@panelcraft.co.uk') {
      try {
        var res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: userVal, password: passVal })
        });
        var data = await res.json();
        if (res.ok && data && data.ok && data.token) {
          if (typeof window.showToast === 'function') {
            window.showToast('Signed in as Workshop Admin. Opening dashboard...');
          }
          window.parent.postMessage({
            type: 'PANELCUT_ADMIN_LOGIN',
            token: data.token,
            user: data.user
          }, window.location.origin);
          return;
        }
        if (typeof window.showToast === 'function') {
          window.showToast((data && data.error) || 'Invalid admin username or password.');
        }
        return;
      } catch (err) {
        if (typeof window.showToast === 'function') {
          window.showToast('Unable to verify admin login.');
        }
        return;
      }
    }

    if (typeof origSignIn === 'function') {
      origSignIn(e);
    }
  };

  // Forward placed storefront orders into the PanelCut Pro Admin Backend
  var origPlaceOrder = window.handlePlaceOrder;
  window.handlePlaceOrder = function(e) {
    try {
      var fullname = (document.getElementById('co-fullname') && document.getElementById('co-fullname').value || 'Storefront Client').trim();
      var company = (document.getElementById('co-company') && document.getElementById('co-company').value || '').trim();
      var po = (document.getElementById('co-po') && document.getElementById('co-po').value || 'Storefront Cut Order').trim();
      var totals = typeof computeCartTotals === 'function' ? computeCartTotals() : null;
      var itemsCount = (typeof cartState !== 'undefined' && cartState && Array.isArray(cartState.items)) ? cartState.items.length : 1;

      if (itemsCount > 0) {
        fetch('/api/storefront/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: po || 'Storefront Cut Order',
            client: company || fullname,
            sheets: Math.max(1, itemsCount * 3),
            amount: totals ? Math.round(totals.totalIncVat) : 295
          })
        }).catch(function() {});
      }
    } catch (err) {}

    if (typeof origPlaceOrder === 'function') {
      origPlaceOrder(e);
    }
  };
})();
</script>
`;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Ensure initial backend store exists
  loadStore();

  // Health & Authentication endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'panelcut-pro-backend', timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body as { username?: unknown; password?: unknown };
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }
    if (!verifyAdminCredentials(username, password)) {
      res.status(401).json({ error: 'Invalid admin username or password' });
      return;
    }

    const session: SessionPayload = {
      username: 'admin',
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
    };
    const token = signSessionToken(session);
    res.json({
      ok: true,
      token,
      user: { username: 'admin', role: 'admin' },
    });
  });

  app.get('/api/auth/me', requireAdmin, (req, res) => {
    const session = (req as express.Request & { adminSession?: SessionPayload }).adminSession;
    res.json({ ok: true, user: { username: session?.username || 'admin', role: 'admin' } });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Protected Admin Backend API endpoints
  app.get('/api/dashboard', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      dashboard: store.dashboard,
      undoCount: store.undoStack.length,
      lastUndoLabel: store.undoStack[store.undoStack.length - 1]?.label || null,
    });
  });

  app.post('/api/dashboard', requireAdmin, (req, res) => {
    const { dashboard, actionLabel } = req.body as {
      dashboard?: DashboardState;
      actionLabel?: string;
    };
    if (!dashboard || typeof dashboard !== 'object') {
      res.status(400).json({ error: 'Missing dashboard payload' });
      return;
    }
    const store = loadStore();
    const snapshot: UndoSnapshot = {
      id: `undo-${Date.now()}`,
      label: typeof actionLabel === 'string' && actionLabel.trim() ? actionLabel.trim() : 'Dashboard update',
      timestamp: new Date().toISOString(),
      state: structuredClone(store.dashboard),
    };
    store.undoStack.push(snapshot);
    if (store.undoStack.length > 40) {
      store.undoStack.shift();
    }
    store.dashboard = dashboard;
    saveStore(store);
    res.json({
      dashboard: store.dashboard,
      undoCount: store.undoStack.length,
      lastUndoLabel: snapshot.label,
    });
  });

  app.post('/api/dashboard/undo', requireAdmin, (_req, res) => {
    const store = loadStore();
    if (store.undoStack.length === 0) {
      res.json({
        restored: false,
        dashboard: store.dashboard,
        undoCount: 0,
        lastUndoLabel: null,
      });
      return;
    }
    const previous = store.undoStack.pop()!;
    store.dashboard = previous.state;
    saveStore(store);
    res.json({
      restored: true,
      undoneLabel: previous.label,
      dashboard: store.dashboard,
      undoCount: store.undoStack.length,
      lastUndoLabel: store.undoStack[store.undoStack.length - 1]?.label || null,
    });
  });

  app.post('/api/dashboard/reset', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.undoStack.push({
      id: `undo-${Date.now()}`,
      label: 'Reset dashboard defaults',
      timestamp: new Date().toISOString(),
      state: structuredClone(store.dashboard),
    });
    store.dashboard = structuredClone(DEFAULT_DASHBOARD_STATE);
    saveStore(store);
    res.json({
      dashboard: store.dashboard,
      undoCount: store.undoStack.length,
      lastUndoLabel: 'Reset dashboard defaults',
    });
  });

  // Public storefront order ingestion endpoint (syncs public customer orders into Admin Dashboard)
  app.post('/api/storefront/orders', (req, res) => {
    const { title, client, sheets, amount } = req.body as {
      title?: unknown;
      client?: unknown;
      sheets?: unknown;
      amount?: unknown;
    };

    const safeTitle =
      typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'Storefront Cut Order';
    const safeClient =
      typeof client === 'string' && client.trim() ? client.trim().slice(0, 60) : 'Online Customer';
    const safeSheets = Math.max(1, Math.min(500, Number(sheets) || 1));
    const safeAmount = Math.max(0, Math.min(250000, Number(amount) || 0));

    const store = loadStore();
    const now = new Date();
    const nextNum = 1049 + store.dashboard.orders.length;
    const newOrder: CuttingOrder = {
      id: `ORD-2026-${nextNum}`,
      title: safeTitle,
      client: safeClient,
      date: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      sheets: safeSheets,
      amount: safeAmount,
      sawLine: 'Beam Saw #1',
      status: 'Waiting',
    };

    store.dashboard.orders = [newOrder, ...store.dashboard.orders];
    store.dashboard.recentActivity = [
      {
        id: `act-${Date.now()}`,
        group: 'Today' as const,
        badge: 'WEB',
        badgeTone: 'blue' as const,
        actor: 'storefront',
        title: `Placed ${newOrder.id}`,
        detail: `${newOrder.title} · £${newOrder.amount}`,
        time: newOrder.time,
      },
      ...store.dashboard.recentActivity,
    ].slice(0, 8);
    saveStore(store);

    res.status(201).json({ ok: true, orderId: newOrder.id });
  });

  // Public-ready manifest endpoint for the customer-facing frontend
  app.get('/api/frontend-manifest', (_req, res) => {
    const store = loadStore();
    res.json({
      brand: 'PanelCut Pro',
      currency: 'GBP',
      vatIncluded: store.dashboard.vatIncluded,
      topDecors: store.dashboard.topDecors,
      activeOrdersCount: store.dashboard.orders.length,
      integratedPages: store.dashboard.integratedPages,
      modules: Object.values(MODULE_REGISTRY).map((m) => ({
        slug: m.slug,
        title: m.title,
        description: m.description,
      })),
      syncedModules: store.syncedModules,
      generatedAt: new Date().toISOString(),
    });
  });

  app.post('/api/frontend-sync', requireAdmin, (req, res) => {
    const { moduleSlug, payload } = req.body as { moduleSlug?: string; payload?: unknown };
    if (!moduleSlug) {
      res.status(400).json({ error: 'Missing moduleSlug' });
      return;
    }
    const store = loadStore();
    store.syncedModules[moduleSlug] = {
      updatedAt: new Date().toISOString(),
      payload: payload ?? {},
    };
    saveStore(store);
    res.json({ ok: true, moduleSlug });
  });

  // Admin-authenticated download of ready-to-upload GoDaddy Node.js deployment .zip
  app.get('/api/godaddy-zip', requireAdmin, (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'panelcut-pro-godaddy.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Deployment zip bundle not found' });
      return;
    }
    res.download(zipPath, 'panelcut-pro-godaddy.zip');
  });

  // Serve the attached customer-facing Frontend verbatim with zero visual/design changes
  app.get('/frontend.html', (_req, res) => {
    const filePath = path.resolve(process.cwd(), 'public/assets/aistudio/FronEnd_1598bbaf.txt');
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Frontend source file missing');
      return;
    }
    let html = fs.readFileSync(filePath, 'utf-8');
    if (html.includes('<head>')) {
      html = html.replace('<head>', `<head>\n${ENV_GUARD_HEAD}`);
    } else if (html.includes('</head>')) {
      html = html.replace('</head>', `${ENV_GUARD_HEAD}\n</head>`);
    } else {
      html = `${ENV_GUARD_HEAD}\n${html}`;
    }
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${FRONTEND_BRIDGE_SCRIPT}\n</body>`);
    } else {
      html += FRONTEND_BRIDGE_SCRIPT;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  });

  // Serve each attached HTML admin menu module cleanly without altering functionality
  app.get('/modules/:slug.html', (req, res) => {
    const slug = req.params.slug as keyof typeof MODULE_REGISTRY;
    const meta = MODULE_REGISTRY[slug];
    if (!meta) {
      res.status(404).send('Module not found');
      return;
    }
    const filePath = path.resolve(process.cwd(), 'public/assets/aistudio', meta.sourceFile);
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Module source file missing');
      return;
    }
    let html = fs.readFileSync(filePath, 'utf-8');
    if (html.includes('</head>')) {
      html = html.replace('</head>', `${UNIFIED_FONTS_HEAD}\n</head>`);
    } else {
      html = `${UNIFIED_FONTS_HEAD}\n${html}`;
    }
    const bridge = buildModuleBridgeScript(slug);
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${bridge}\n</body>`);
    } else {
      html += bridge;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  if (typeof PORT === 'number') {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`PanelCut Pro Admin Backend running on http://0.0.0.0:${PORT}`);
    });
  } else {
    app.listen(PORT, () => {
      console.log(`PanelCut Pro Admin Backend listening on socket ${PORT}`);
    });
  }
}

startServer();
