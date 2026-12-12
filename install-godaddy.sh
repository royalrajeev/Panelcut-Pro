#!/usr/bin/env bash
set -euo pipefail

APP_NAME="PanelCut Pro"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "============================================================"
echo "  ${APP_NAME} — GoDaddy Installer"
echo "============================================================"

# 1. Verify Node.js & npm
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] Node.js (v20+) and npm are required but were not found."
  echo "  - On GoDaddy cPanel: Open 'Setup Node.js App', create a Node 20+ app,"
  echo "    activate its virtual environment (source ~/nodevenv/.../bin/activate),"
  echo "    and re-run: bash install-godaddy.sh"
  echo "  - On GoDaddy VPS (Ubuntu): curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "[ERROR] Node.js v18+ is required (detected $(node -v)). Please select Node 20 or 22."
  exit 1
fi
echo "[1/5] Using Node $(node -v) and npm $(npm -v)"

# 2. Install packages
echo "[2/5] Installing Node dependencies..."
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

# 3. Build frontend & GoDaddy Node server bundle
echo "[3/5] Building production frontend (dist/) and server (dist-server/server.cjs)..."
npm run build:godaddy

# 4. Prepare persistent data directory & secure .env file
echo "[4/5] Preparing data directory and .env configuration..."
mkdir -p "$APP_DIR/data"

if [ ! -f "$APP_DIR/.env" ]; then
  RAND_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
  ADMIN_USER_VAL="admin"
  ADMIN_PASS_VAL=""
  PORT_VAL="3000"
  APP_URL_VAL=""

  if [ -t 0 ]; then
    read -r -p "Enter your domain URL (e.g. https://yourdomain.com, optional): " APP_URL_VAL || true
    read -r -p "Enter HTTP port [3000]: " INPUT_PORT || true
    if [ -n "${INPUT_PORT:-}" ]; then
      PORT_VAL="$INPUT_PORT"
    fi
    read -r -p "Admin username [admin]: " INPUT_USER || true
    if [ -n "${INPUT_USER:-}" ]; then
      ADMIN_USER_VAL="$INPUT_USER"
    fi
    read -r -s -p "Custom Admin password (leave blank to keep default): " ADMIN_PASS_VAL || true
    echo ""
  fi

  cat > "$APP_DIR/.env" <<EOF
NODE_ENV=production
PORT=${PORT_VAL}
APP_URL=${APP_URL_VAL}
SESSION_SECRET=${RAND_SECRET}
ADMIN_USERNAME=${ADMIN_USER_VAL}
ADMIN_PASSWORD=${ADMIN_PASS_VAL}
EOF
  chmod 600 "$APP_DIR/.env"
  echo "  -> Created .env with generated SESSION_SECRET (permissions 600)"
else
  echo "  -> Existing .env detected; preserving current settings."
fi

# 5. Start or report startup command
echo "[5/5] Verifying production startup..."
if command -v pm2 >/dev/null 2>&1; then
  pm2 startOrRestart "$APP_DIR/ecosystem.config.cjs" --update-env
  pm2 save || true
  echo ""
  echo "============================================================"
  echo "  Installation complete! Running under PM2 (panelcut-pro)."
  echo "  Check status: pm2 status"
  echo "  View logs:    pm2 logs panelcut-pro"
  echo "============================================================"
else
  echo ""
  echo "============================================================"
  echo "  Build complete!"
  echo ""
  echo "  - If using GoDaddy cPanel ('Setup Node.js App'):"
  echo "      1. Set 'Application startup file' to: app.cjs"
  echo "      2. Click 'Restart' in cPanel Node.js App."
  echo ""
  echo "  - If using GoDaddy VPS:"
  echo "      Run directly:  node app.cjs"
  echo "      Or with PM2:   npm install -g pm2 && pm2 start ecosystem.config.cjs && pm2 save"
  echo "============================================================"
fi
