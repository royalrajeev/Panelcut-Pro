'use strict';

const fs = require('fs');
const path = require('path');

// Always boot in production mode when launched via GoDaddy cPanel / Node.js startup file
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

const serverBundlePath = path.join(__dirname, 'dist-server', 'server.cjs');
const frontendDistIndex = path.join(__dirname, 'dist', 'index.html');

if (!fs.existsSync(serverBundlePath) || !fs.existsSync(frontendDistIndex)) {
  console.error(
    '[PanelCut Pro] Production build files are missing.\n' +
      'Run "bash install-godaddy.sh" or "npm run build:godaddy" before starting app.cjs.'
  );
  process.exit(1);
}

require(serverBundlePath);
