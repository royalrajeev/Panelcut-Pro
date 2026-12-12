# GoDaddy Installation Guide — PanelCut Pro / PANELCRAFT

This project is a full-stack **Node.js + Express + React (Vite)** application. Upload it using GoDaddy's **"Upload a zip"** Node.js app setup, **cPanel Node.js Hosting**, or a **GoDaddy VPS**.

---

## Option A (Fastest) — GoDaddy "Upload a zip" Node.js App Screen

On the GoDaddy **"Let's set up your Node.js app"** screen:

1. **Get `panelcut-pro-godaddy.zip`**
   - Either grab `panelcut-pro-godaddy.zip` from the project root folder, **or** sign in to `/admin` in your preview app, click **Integrate Page** in the top bar, and click **Download .zip**.
2. **Upload on GoDaddy**
   - Click **Upload a zip** and select `panelcut-pro-godaddy.zip` (`package.json` is already at the root of the zip, and `dist/` + `dist-server/server.cjs` are pre-built).
3. **Verify App Settings (if prompted)**
   - **Node.js version**: `20` or `22`
   - **Build command**: `npm run build` (already configured)
   - **Start command**: `npm start` (runs `node app.cjs`)
4. **Add Environment Variables in GoDaddy Settings**
   - `NODE_ENV` = `production`
   - `SESSION_SECRET` = any long random string (32+ chars)
   - `ADMIN_USERNAME` = `admin`
   - `ADMIN_PASSWORD` = your chosen admin password
5. **Deploy & Open**
   - Public storefront: `https://yourdomain.com/`
   - Admin dashboard login: `https://yourdomain.com/admin` (or click **YOUR ACCOUNT** on the storefront)

---

## Option B — GoDaddy cPanel Web Hosting ("Setup Node.js App")

1. Extract `panelcut-pro-godaddy.zip` via **cPanel → File Manager** into `/home/YOUR_CPANEL_USER/panelcut-pro` (outside `public_html`).
2. Open **cPanel → Software → Setup Node.js App → Create Application**:
   - **Node.js version**: **20.x** or **22.x**
   - **Application mode**: `Production`
   - **Application root**: `panelcut-pro`
   - **Application URL**: select your domain
   - **Application startup file**: `app.cjs`
3. Open **cPanel → Terminal**, activate the Node virtual environment command shown on the cPanel Node.js App page, and run:
   ```bash
   bash install-godaddy.sh
   ```
4. Click **Restart** in **Setup Node.js App**.

---

## Option C — GoDaddy VPS (Ubuntu / AlmaLinux)

```bash
unzip panelcut-pro-godaddy.zip -d /var/www/panelcut-pro
cd /var/www/panelcut-pro
sudo npm install -g pm2
bash install-godaddy.sh
pm2 startup
```

Then proxy port `80`/`443` in Nginx or Apache to `http://127.0.0.1:3000`.
