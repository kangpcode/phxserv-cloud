import type { CloudState } from '../types'
import { CLOUD_FAVICON, CLOUD_LOGO_SVG } from './logo'

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const SHARED_STYLES = `
:root {
  --bg: #0b1120;
  --bg-elev: #111a2e;
  --bg-card: #16223b;
  --border: #253659;
  --text: #e2e8f0;
  --muted: #94a3b8;
  --accent: #38bdf8;
  --accent-strong: #0284c7;
  --ok: #10b981;
  --warn: #f59e0b;
  --danger: #ef4444;
  --purple: #a78bfa;
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.5;
}
a { color: var(--accent); text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }
button {
  cursor: pointer;
  border: 1px solid var(--border);
  background: #1d2d4d;
  color: var(--text);
  border-radius: 8px;
  padding: 7px 12px;
  transition: background 0.15s, border-color 0.15s;
}
button:hover { background: #263b63; border-color: #3b578c; }
button.primary {
  background: linear-gradient(135deg, #0284c7, #2563eb);
  border-color: #38bdf8;
  color: #fff;
  font-weight: 600;
}
button.primary:hover { filter: brightness(1.1); }
button.success { background: #059669; border-color: #10b981; color: #fff; }
button.warn { background: #b45309; border-color: #f59e0b; color: #fff; }
button.danger { background: #b91c1c; border-color: #ef4444; color: #fff; }
button.sm { padding: 4px 9px; font-size: 12px; border-radius: 6px; }
input, select, textarea {
  width: 100%;
  background: #0d1526;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 10px;
  color: var(--text);
}
input:focus, select:focus, textarea:focus { outline: none; border-color: var(--accent); }
.layout { display: grid; grid-template-columns: 252px 1fr; min-height: 100vh; }
.sidebar {
  background: var(--bg-elev);
  border-right: 1px solid var(--border);
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px 12px;
  border-bottom: 1px solid var(--border);
}
.brand-badge {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  display: grid;
  place-items: center;
  font-weight: 800;
  color: #fff;
}
.nav { display: flex; flex-direction: column; gap: 4px; }
.nav button {
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  padding: 8px 11px;
  border-radius: 8px;
  color: var(--muted);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.nav button:hover { background: #192642; color: var(--text); }
.nav button.active {
  background: rgba(56, 189, 248, 0.14);
  border-color: rgba(56, 189, 248, 0.45);
  color: #fff;
  font-weight: 600;
}
.main { padding: 20px 24px 40px; overflow-x: hidden; }
.topbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}
.grid { display: grid; gap: 14px; }
.grid-2 { grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); }
.grid-3 { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.grid-4 { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
}
.card h3 { margin: 0 0 12px; font-size: 15px; }
.metric-val { font-size: 23px; font-weight: 700; margin: 4px 0; }
.muted { color: var(--muted); font-size: 12px; }
.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: #10192d;
  font-weight: 600;
}
.pill.ok { border-color: rgba(16,185,129,.5); color: #34d399; background: rgba(16,185,129,.12); }
.pill.warn { border-color: rgba(245,158,11,.5); color: #fbbf24; background: rgba(245,158,11,.12); }
.pill.danger { border-color: rgba(239,68,68,.5); color: #f87171; background: rgba(239,68,68,.12); }
.pill.info { border-color: rgba(56,189,248,.5); color: #7dd3fc; background: rgba(56,189,248,.12); }
.pill.pro { border-color: rgba(167,139,250,.55); color: #c4b5fd; background: rgba(167,139,250,.14); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 8px 10px; border-bottom: 1px solid var(--border); text-align: left; vertical-align: middle; }
th { color: var(--muted); font-weight: 600; font-size: 12px; }
.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; align-items: end; }
.field label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
.bar { height: 8px; border-radius: 999px; background: #0d1526; overflow: hidden; border: 1px solid var(--border); }
.bar > span { display: block; height: 100%; background: linear-gradient(90deg, #38bdf8, #10b981); }
.toast {
  position: fixed; right: 18px; bottom: 18px; z-index: 9999;
  padding: 10px 14px; border-radius: 10px; background: #0f172a; border: 1px solid var(--accent);
  color: #fff; box-shadow: 0 12px 30px rgba(0,0,0,0.45); display: none; max-width: 440px;
}
.modal-backdrop {
  position: fixed; inset: 0; background: rgba(2,6,23,0.75);
  display: none; place-items: center; z-index: 9998; padding: 20px;
}
.modal {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: 12px;
  max-width: 820px; width: 100%; max-height: 86vh; overflow: auto; padding: 18px;
}
pre {
  background: #09101f; border: 1px solid var(--border); border-radius: 8px;
  padding: 12px; overflow: auto; font-size: 12px; white-space: pre-wrap;
}
.term-out {
  background: #040812; color: #34d399; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  min-height: 220px; max-height: 360px; overflow: auto; padding: 12px; border-radius: 8px; border: 1px solid var(--border);
  white-space: pre-wrap;
}
.hidden { display: none !important; }
@media (max-width: 860px) {
  .layout { grid-template-columns: 1fr; }
  .sidebar { border-right: 0; border-bottom: 1px solid var(--border); }
}
`

export function renderCloudLoginPage(panelTitle = 'PhoeniXServ Cloud', version = '1.0.0'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(panelTitle)} — Sign In</title>
  <style>
    ${SHARED_STYLES}
    body {
      min-height: 100vh; display: grid; place-items: center; padding: 20px;
      background: radial-gradient(circle at 20% 20%, rgba(56,189,248,0.14), transparent 45%),
                  radial-gradient(circle at 80% 10%, rgba(99,102,241,0.16), transparent 45%), var(--bg);
    }
    .login-card {
      width: 100%; max-width: 430px; background: var(--bg-card);
      border: 1px solid var(--border); border-radius: 16px; padding: 28px;
      box-shadow: 0 24px 55px rgba(0, 0, 0, 0.45);
    }
  </style>
</head>
<body>
  <div class="login-card">
    <div class="brand" style="border-bottom: 1px solid var(--border); margin-bottom: 18px;">
      <div class="brand-badge">P</div>
      <div>
        <div style="font-weight:700;font-size:16px;">${escapeHtml(panelTitle)}</div>
        <div class="muted">Monolith Cloud Panel (cPanel + WHMCS + aaPanel) · v${escapeHtml(version)}</div>
      </div>
    </div>

    <form id="login-form" class="grid" style="gap: 14px;">
      <div class="field"><label for="username">Username</label><input id="username" name="username" autocomplete="username" placeholder="Admin or Client username" required /></div>
      <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" placeholder="Password" required /></div>
      <div id="login-error" class="pill danger hidden"></div>
      <button type="submit" class="primary" id="login-btn">Sign In to Cloud Panel</button>
    </form>

    <div class="muted" style="margin-top: 16px; border-top: 1px solid var(--border); padding-top: 12px;">
      Connected to PhoeniXServ Portal (<code>api-phxserv.pcode.my.id</code>)
    </div>
  </div>
  <script>
    const form = document.getElementById('login-form');
    const errBox = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Signing in...';
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            username: document.getElementById('username').value.trim(),
            password: document.getElementById('password').value
          })
        });
        const data = await res.json();
        if (!res.ok) {
          errBox.textContent = data.message || 'Authentication failed';
          errBox.classList.remove('hidden');
          return;
        }
        window.location.href = data.redirectTo || '/';
      } catch {
        errBox.textContent = 'Network error while signing in';
        errBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign In to Cloud Panel';
      }
    });
  </script>
</body>
</html>`
}

export function renderAdminDashboardPage(username: string, state: CloudState): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(state.panelSettings.panelName)} — Cloud Admin</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>${SHARED_STYLES}</style>
  <script src="https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs/loader.js"></script>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-badge">P</div>
        <div>
          <div style="font-weight:700;" id="sb-panel-name">${escapeHtml(state.panelSettings.panelName)}</div>
          <div class="muted">v${escapeHtml(state.panelSettings.panelVersion)} · <span id="sb-node-name">${escapeHtml(state.panelSettings.hostname)}</span></div>
        </div>
      </div>

      <nav class="nav" id="admin-nav">
        <button class="active" data-tab="overview">Overview & Monitor <span class="pill ok" id="nav-lic-badge">...</span></button>
        <button data-tab="sites">Websites, App & SSL <span class="pill info" id="nav-sites-count">0</span></button>
        <button data-tab="dns">DNS Zones & Email <span class="pill" id="nav-dns-count">0</span></button>
        <button data-tab="services">Runtimes, Logs & Config <span class="pill info" id="nav-svc-count">0</span></button>
        <button data-tab="databases">Databases & FTP <span class="pill" id="nav-db-count">0</span></button>
        <button data-tab="docker">Docker & Web Terminal</button>
        <button data-tab="files">File Manager</button>
        <button data-tab="cron">Cron Jobs</button>
        <button data-tab="security">Firewall & Real Backups</button>
        <button data-tab="billing">WHMCS Billing & Clients <span class="pill warn" id="nav-inv-count">0</span></button>
        <button data-tab="plugins">Plugin Store (aaPanel) <span class="pill pro" id="nav-plg-count">0</span></button>
        <button data-tab="portal">Portal, Settings & Audit</button>
      </nav>

      <div style="margin-top:auto; border-top:1px solid var(--border); padding-top:12px;">
        <div class="muted">Signed in as <strong>${escapeHtml(username)}</strong> (Root Admin)</div>
        <div class="row" style="margin-top:8px;">
          <button class="sm" id="btn-refresh-all">Refresh</button>
          <button class="sm danger" id="btn-logout">Logout</button>
        </div>
      </div>
    </aside>

    <main class="main">
      <div class="topbar">
        <div>
          <h2 style="margin:0;">PhoeniXServ Cloud Control Plane</h2>
          <div class="muted">Monolith Cloud Hosting + WHMCS Billing + Live Host Ops</div>
        </div>
        <div class="row">
          <span class="pill info" id="hdr-exec-mode">mode: ${escapeHtml(state.panelSettings.execMode)}</span>
          <span class="pill" id="hdr-portal-status">Portal: idle</span>
          <button class="sm primary" id="btn-quick-sync">Auto-Sync &amp; Detect Updates</button>
          <button class="sm" id="btn-quick-hb">Heartbeat</button>
        </div>
      </div>

      <div id="update-banner" class="card hidden" style="margin-bottom:16px;border-color:var(--warn);background:rgba(245,158,11,0.1);"></div>

      <!-- TAB: OVERVIEW -->
      <section class="tab-panel" id="tab-overview">
        <div class="grid grid-4" id="telemetry-cards"></div>
        <div class="grid grid-2" style="margin-top:14px;">
          <div class="card">
            <h3>License & Portal Entitlement</h3>
            <div id="overview-license-box"></div>
            <div class="row" style="margin-top:12px;">
              <button class="sm primary" onclick="verifyLicense()">Verify License</button>
              <button class="sm" onclick="probeHostBinaries()">Probe Host Binaries</button>
              <button class="sm" onclick="checkPanelUpdate()">Check Update</button>
              <button class="sm" onclick="runLifecycle()">Overdue Lifecycle</button>
            </div>
          </div>
          <div class="card">
            <h3>Live Host Ports & Process Monitor</h3>
            <div class="row" style="margin-bottom:8px;">
              <button class="sm" onclick="loadSystemInspect()">Refresh Live OS Stats</button>
            </div>
            <div id="overview-ports-box" class="muted" style="margin-bottom:8px;">Click Refresh Live OS Stats to inspect TCP listening ports.</div>
            <div class="table-wrap" style="max-height:170px;overflow:auto;">
              <table><thead><tr><th>PID</th><th>Command</th><th>CPU%</th><th>RAM%</th><th></th></tr></thead><tbody id="proc-tbody"></tbody></table>
            </div>
          </div>
        </div>
        <div class="card" style="margin-top:14px;">
          <h3>Recent Audit Activity</h3>
          <div class="table-wrap">
            <table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead><tbody id="overview-audit-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <!-- TAB: WEBSITES, APPS & SSL -->
      <section class="tab-panel hidden" id="tab-sites">
        <div class="card" style="margin-bottom:14px;">
          <h3>Deploy Website / Virtual Host</h3>
          <form id="form-add-site" class="form-grid">
            <div class="field"><label>Domain</label><input id="site-domain" placeholder="app.example.com" required /></div>
            <div class="field"><label>Tenant</label><select id="site-tenant"></select></div>
            <div class="field"><label>Web Server</label><select id="site-webserver"><option value="nginx">Nginx</option><option value="caddy">Caddy</option><option value="apache">Apache</option></select></div>
            <div class="field"><label>Runtime</label><select id="site-runtime"><option value="php">PHP</option><option value="node">Node.js</option><option value="python">Python</option><option value="static">Static</option><option value="proxy">Reverse Proxy</option></select></div>
            <div class="field"><label>PHP Version</label><input id="site-php" value="8.3" /></div>
            <div class="field"><label>Proxy Target</label><input id="site-proxy" placeholder="http://127.0.0.1:3000" /></div>
            <div class="field"><label>Auto SSL</label><select id="site-ssl"><option value="1">SSL Enabled</option><option value="0">HTTP Only</option></select></div>
            <div><button type="submit" class="primary">Create Website</button></div>
          </form>
        </div>
        <div class="card">
          <h3>Hosted Websites</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Domain</th><th>Tenant</th><th>Stack</th><th>SSL</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody id="sites-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: DNS & EMAIL -->
      <section class="tab-panel hidden" id="tab-dns">
        <div class="grid grid-2">
          <div class="card">
            <h3>DNS Zones</h3>
            <form id="form-add-dns" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Domain</label><input id="dns-domain" placeholder="example.com" required /></div>
              <div class="field"><label>Server IP</label><input id="dns-ip" value="127.0.0.1" /></div>
              <div class="field"><label>Tenant</label><select id="dns-tenant"></select></div>
              <div><button type="submit" class="primary">Create Zone</button></div>
            </form>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Domain</th><th>Records</th><th>Actions</th></tr></thead>
                <tbody id="dns-tbody"></tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h3>Email / SMTP Accounts</h3>
            <form id="form-add-mail" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Email Address</label><input id="mail-addr" placeholder="info@example.com" required /></div>
              <div class="field"><label>Password</label><input id="mail-pass" type="password" value="mail12345" required /></div>
              <div class="field"><label>Quota MB</label><input id="mail-quota" type="number" value="1024" /></div>
              <div class="field"><label>Tenant</label><select id="mail-tenant"></select></div>
              <div><button type="submit" class="primary">Create Mailbox</button></div>
            </form>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Address</th><th>Domain</th><th>Quota</th><th>Status</th><th></th></tr></thead>
                <tbody id="mail-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB: SERVICES & RUNTIMES -->
      <section class="tab-panel hidden" id="tab-services">
        <div class="card">
          <div class="row" style="justify-content:space-between;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;">PhoeniXServ Runtimes &amp; Services</h3>
              <div class="muted">Auto-detects &amp; auto-adds latest software versions from Portal &amp; upstream feeds (older versions preserved)</div>
            </div>
            <div class="row">
              <button class="sm" onclick="probeHostBinaries()">Probe Host Binaries</button>
              <button class="sm" onclick="detectServiceUpdates(false)">Detect Updates</button>
              <button class="sm primary" onclick="detectServiceUpdates(true)">Auto-Add Latest</button>
              <button class="sm success" onclick="upgradeAllServices()">Upgrade All Outdated</button>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Service</th><th>Active / Host Binary</th><th>Install Version</th><th>Port / PID</th><th>Status</th><th>Controls</th></tr></thead>
              <tbody id="services-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: DATABASES & FTP -->
      <section class="tab-panel hidden" id="tab-databases">
        <div class="grid grid-2">
          <div class="card">
            <h3>Create Database</h3>
            <form id="form-add-db" class="form-grid" style="margin-bottom:14px;">
              <div class="field"><label>Engine</label><select id="db-engine"><option value="mysql">MySQL</option><option value="mariadb">MariaDB</option><option value="postgresql">PostgreSQL</option><option value="redis">Redis</option><option value="mongodb">MongoDB</option></select></div>
              <div class="field"><label>DB Name</label><input id="db-name" placeholder="app_prod" required /></div>
              <div class="field"><label>Username</label><input id="db-user" placeholder="app_usr" /></div>
              <div class="field"><label>Tenant</label><select id="db-tenant"></select></div>
              <div><button type="submit" class="primary">Create DB</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Name</th><th>Engine</th><th>User</th><th>Port</th><th></th></tr></thead><tbody id="db-tbody"></tbody></table></div>
          </div>
          <div class="card">
            <h3>FTP Accounts</h3>
            <form id="form-add-ftp" class="form-grid" style="margin-bottom:14px;">
              <div class="field"><label>Username</label><input id="ftp-user" placeholder="deploy_ftp" required /></div>
              <div class="field"><label>Password</label><input id="ftp-pass" type="password" value="ftp12345" required /></div>
              <div class="field"><label>Quota (MB)</label><input id="ftp-quota" type="number" value="2048" /></div>
              <div class="field"><label>Tenant</label><select id="ftp-tenant"></select></div>
              <div><button type="submit" class="primary">Create FTP</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Username</th><th>Home</th><th>Quota</th><th>Status</th><th></th></tr></thead><tbody id="ftp-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      <!-- TAB: DOCKER & WEB TERMINAL -->
      <section class="tab-panel hidden" id="tab-docker">
        <div class="grid grid-2">
          <div class="card">
            <h3>Docker / Container Orchestrator</h3>
            <form id="form-add-cnt" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Name</label><input id="cnt-name" placeholder="worker-queue" required /></div>
              <div class="field"><label>Image</label><input id="cnt-image" placeholder="node:22-alpine" required /></div>
              <div class="field"><label>Ports</label><input id="cnt-ports" placeholder="127.0.0.1:4000->4000/tcp" /></div>
              <div><button type="submit" class="primary">Deploy Container</button></div>
            </form>
            <div id="docker-daemon-info" class="muted" style="margin-bottom:8px;"></div>
            <div class="table-wrap">
              <table><thead><tr><th>Name</th><th>Image</th><th>Ports</th><th>Status</th><th>Actions</th></tr></thead><tbody id="cnt-tbody"></tbody></table>
            </div>
          </div>

          <div class="card">
            <h3>Admin Console / Shell Terminal</h3>
            <form id="form-terminal" class="row" style="margin-bottom:10px;">
              <input id="term-cmd" placeholder="e.g. ls -la, df -h, uname -a, nginx -v" style="flex:1;" />
              <button type="submit" class="primary">Run</button>
            </form>
            <div id="term-out" class="term-out">PhoeniXServ Cloud Console ready. Type a diagnostic or system command above.</div>
          </div>
        </div>
      </section>

      <!-- TAB: FILE MANAGER -->
      <section class="tab-panel hidden" id="tab-files">
        <div class="card">
          <h3>Scoped File Manager</h3>
          <div class="row" style="margin-bottom:10px;">
            <input id="fm-path" placeholder="Relative path (empty = root)" style="flex:1;" />
            <button class="sm primary" onclick="loadFiles()">Open</button>
            <button class="sm" onclick="fmUp()">Up</button>
          </div>
          <div class="row" style="margin-bottom:10px;">
            <input id="fm-new-name" placeholder="folder or filename.txt" style="flex:1;" />
            <button class="sm" onclick="fmMkdir()">+ Folder</button>
            <button class="sm success" onclick="fmNewFile()">+ File</button>
          </div>
          <div class="row" style="margin-bottom:10px;flex-wrap:wrap;gap:6px;">
            <button class="sm" onclick="fmInfo()">Info</button>
            <button class="sm" onclick="fmZip()">Zip</button>
            <button class="sm" onclick="fmUnzip()">Unzip</button>
            <button class="sm" onclick="fmMove()">Move</button>
          </div>
          <div class="table-wrap" style="max-height:280px;overflow:auto;">
            <table><thead><tr><th>Name</th><th>Kind</th><th>Size</th><th></th></tr></thead><tbody id="fm-tbody"></tbody></table>
          </div>
          <div id="fm-editor-box" class="hidden" style="margin-top:12px;">
            <div class="row" style="justify-content:space-between;margin-bottom:6px;">
              <strong id="fm-editing-path"></strong>
              <button class="sm primary" onclick="fmSaveFile()">Save File</button>
            </div>
            <textarea id="fm-editor" rows="8"></textarea>
          </div>
        </div>
      </section>

      <!-- TAB: CRON JOBS -->
      <section class="tab-panel hidden" id="tab-cron">
        <div class="card">
          <h3>Cron Scheduler (Live Runner)</h3>
          <form id="form-add-cron" class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Name</label><input id="cron-name" placeholder="Queue Worker" required /></div>
            <div class="field"><label>Schedule</label><input id="cron-sched" value="*/5 * * * *" required /></div>
            <div class="field"><label>Command</label><input id="cron-cmd" placeholder="php -v" required /></div>
            <div><button type="submit" class="primary">Add Cron</button></div>
          </form>
          <div class="table-wrap">
            <table><thead><tr><th>Name</th><th>Schedule</th><th>Last Output</th><th>Actions</th></tr></thead><tbody id="cron-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <!-- TAB: SECURITY & BACKUPS -->
      <section class="tab-panel hidden" id="tab-security">
        <div class="grid grid-2">
          <div class="card">
            <h3>Firewall & WAF Rules</h3>
            <form id="form-add-fw" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Port</label><input id="fw-port" placeholder="8080" required /></div>
              <div class="field"><label>Protocol</label><select id="fw-proto"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="both">Both</option></select></div>
              <div class="field"><label>Action</label><select id="fw-action"><option value="allow">Allow</option><option value="deny">Deny</option></select></div>
              <div class="field"><label>Source / IP</label><input id="fw-src" value="0.0.0.0/0" /></div>
              <div><button type="submit" class="primary">Add Rule</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Port</th><th>Proto</th><th>Action</th><th>Source</th><th></th></tr></thead><tbody id="fw-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <h3>Verified Cloud Snapshots & Restore</h3>
            <form id="form-add-bkp" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Scope</label><select id="bkp-scope"><option value="full">Full Server</option><option value="site">Websites & DNS</option><option value="database">Databases</option></select></div>
              <div class="field"><label>Label</label><input id="bkp-label" placeholder="Pre-deploy snapshot" /></div>
              <div><button type="submit" class="primary">Create Snapshot</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Label</th><th>Scope</th><th>Size</th><th>Actions</th></tr></thead><tbody id="bkp-tbody"></tbody></table></div>
            <div class="row" style="margin-top:12px;"><button class="sm" onclick="exportState()">Export Full JSON State</button></div>
          </div>
        </div>
      </section>

      <!-- TAB: WHMCS BILLING -->
      <section class="tab-panel hidden" id="tab-billing">
        <div class="grid grid-2" style="margin-bottom:14px;">
          <div class="card">
            <h3>Hosting Plans</h3>
            <form id="form-add-plan" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Name</label><input id="plan-name" placeholder="Enterprise Cloud" required /></div>
              <div class="field"><label>Price ($)</label><input id="plan-price" type="number" value="49" /></div>
              <div class="field"><label>Max Sites</label><input id="plan-sites" type="number" value="25" /></div>
              <div class="field"><label>Max DBs</label><input id="plan-dbs" type="number" value="30" /></div>
              <div><button type="submit" class="primary">Add Plan</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Plan</th><th>Price</th><th>Quotas</th><th></th></tr></thead><tbody id="plans-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <div class="row" style="justify-content:space-between;margin-bottom:10px;">
              <h3 style="margin:0;">Clients / Tenants</h3>
              <button class="sm" onclick="recalcDiskUsage()">Recalculate Disk Usage</button>
            </div>
            <form id="form-add-tenant" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Full Name</label><input id="ten-name" placeholder="Acme Studios" required /></div>
              <div class="field"><label>Email</label><input id="ten-email" placeholder="ops@acme.io" required /></div>
              <div class="field"><label>Username</label><input id="ten-user" placeholder="acme" required /></div>
              <div class="field"><label>Password</label><input id="ten-pass" type="password" value="client123" /></div>
              <div class="field"><label>Plan</label><select id="ten-plan"></select></div>
              <div><button type="submit" class="primary">Create Tenant</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Client</th><th>Plan / Disk</th><th>Status</th><th>Action</th></tr></thead><tbody id="tenants-tbody"></tbody></table></div>
          </div>
        </div>

        <div class="grid grid-2">
          <div class="card">
            <div class="row" style="justify-content:space-between;margin-bottom:10px;">
              <h3 style="margin:0;">Orders & Invoices</h3>
              <button class="sm warn" onclick="runLifecycle()">Run Overdue Check</button>
            </div>
            <form id="form-add-order" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Tenant</label><select id="ord-tenant"></select></div>
              <div class="field"><label>Plan</label><select id="ord-plan"></select></div>
              <div class="field"><label>Domain</label><input id="ord-domain" placeholder="newclient.com" required /></div>
              <div><button type="submit" class="primary">Create Order</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Description</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody id="inv-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <h3>Support Tickets</h3>
            <form id="form-add-ticket" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Tenant</label><select id="tkt-tenant"></select></div>
              <div class="field"><label>Subject</label><input id="tkt-subject" placeholder="DNS or SSL help" required /></div>
              <div class="field"><label>Message</label><input id="tkt-msg" placeholder="Initial message" required /></div>
              <div><button type="submit" class="primary">Open Ticket</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Subject</th><th>Dept</th><th>Status</th><th>Replies</th><th>Action</th></tr></thead><tbody id="tkt-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      <!-- TAB: PLUGIN STORE -->
      <section class="tab-panel hidden" id="tab-plugins">
        <div class="card">
          <div class="row" style="justify-content:space-between;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;">aaPanel-Style Plugin Marketplace</h3>
              <div class="muted">Install, configure, execute tools, and unlock Pro/Enterprise plugins via PhoeniXServ Portal</div>
            </div>
            <button class="sm primary" onclick="syncPlugins()">Sync Catalog from Portal</button>
          </div>
          <div class="table-wrap">
            <table><thead><tr><th>Plugin</th><th>Category</th><th>Tier</th><th>Version</th><th>State</th><th>Actions</th></tr></thead><tbody id="plugins-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <!-- TAB: PORTAL, SETTINGS & AUDIT -->
      <section class="tab-panel hidden" id="tab-portal">
        <div class="grid grid-2" style="margin-bottom:14px;">
          <div class="card">
            <h3>PhoeniXServ Portal & License Integration</h3>
            <form id="form-portal-cfg" class="grid" style="gap:10px;">
              <div class="field"><label>Portal API URL</label><input id="ptl-url" /></div>
              <div class="field"><label>Cloud Node API Key</label><input id="ptl-key" placeholder="phx_..." /></div>
              <div class="field"><label>Cloud License Code</label><input id="ptl-lic" placeholder="PHX-CLOUD-..." /></div>
              <div class="row">
                <button type="submit" class="primary">Save Portal Config</button>
                <button type="button" onclick="pingPortal()">Ping Portal</button>
                <button type="button" class="success" onclick="verifyLicense()">Verify License</button>
                <button type="button" onclick="sendHeartbeat()">Send Heartbeat</button>
              </div>
              <div class="row">
                <input id="ptl-req-msg" placeholder="License activation / upgrade note" style="flex:1;" />
                <button type="button" onclick="requestActivation()">Request Activation</button>
              </div>
            </form>
            <pre id="ptl-result" style="margin-top:12px;">Portal ready.</pre>
          </div>

          <div class="card">
            <h3>Panel & Runtime Settings</h3>
            <form id="form-panel-settings" class="grid" style="gap:10px;">
              <div class="field"><label>Panel Title</label><input id="set-panel-name" /></div>
              <div class="field"><label>Node Hostname</label><input id="set-node-name" /></div>
              <div class="form-grid">
                <div class="field"><label>Execution Mode</label><select id="set-exec"><option value="dry-run">Dry Run (Safe)</option><option value="systemd">Systemd Host (Live OS)</option></select></div>
                <div class="field"><label>Default Web Server</label><select id="set-ws"><option value="nginx">Nginx</option><option value="caddy">Caddy</option><option value="apache">Apache</option></select></div>
                <div class="field"><label>Default PHP</label><input id="set-php" /></div>
              </div>
              <div class="row">
                <label class="row"><input type="checkbox" id="set-waf" style="width:auto;" /> WAF Enabled</label>
                <label class="row"><input type="checkbox" id="set-f2b" style="width:auto;" /> Fail2Ban Enabled</label>
                <label class="row"><input type="checkbox" id="set-autosync" style="width:auto;" /> Auto-Sync Portal</label>
                <label class="row"><input type="checkbox" id="set-autoadd" style="width:auto;" /> Auto-Add Latest Versions</label>
              </div>
              <button type="submit" class="primary">Save Panel Settings</button>
            </form>
          </div>
        </div>
        <div class="card">
          <h3>Full Audit Log</h3>
          <div class="table-wrap" style="max-height:300px;overflow:auto;">
            <table><thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th></tr></thead><tbody id="full-audit-tbody"></tbody></table>
          </div>
        </div>
      </section>
    </main>
  </div>

  <div class="modal-backdrop" id="modal-backdrop">
    <div class="modal">
      <div class="row" style="justify-content:space-between;margin-bottom:10px;">
        <h3 id="modal-title" style="margin:0;">Modal</h3>
        <button class="sm" onclick="closeModal()">Close</button>
      </div>
      <div id="modal-body"></div>
    </div>
  </div>
  <div class="toast" id="toast"></div>

  <script>
    let STATE = null;
    let CURRENT_DIR = '';
    let EDITING_FILE = '';

    function esc(v) {
      return String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
    }
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3500);
    }
    function openModal(title, htmlContent) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = htmlContent;
      document.getElementById('modal-backdrop').style.display = 'grid';
    }
    function closeModal() { document.getElementById('modal-backdrop').style.display = 'none'; }

    async function api(url, opts = {}) {
      const res = await fetch(url, { headers: { 'content-type': 'application/json', ...(opts.headers || {}) }, ...opts });
      const text = await res.text();
      let data = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
      if (!res.ok) throw new Error(data.message || ('Request failed: ' + res.status));
      return data;
    }

    function switchTab(tabId) {
      document.querySelectorAll('#admin-nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tabId));
      if (tabId === 'files') loadFiles();
      if (tabId === 'cron') loadAll();
      if (tabId === 'docker') loadContainers();
      if (tabId === 'overview') loadSystemInspect();
    }
    document.querySelectorAll('#admin-nav button').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    document.getElementById('btn-logout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; });
    document.getElementById('btn-refresh-all').addEventListener('click', () => loadAll());
    document.getElementById('btn-quick-sync').addEventListener('click', async () => {
      try {
        toast('Running full Portal + Upstream auto-sync...');
        const r = await api('/api/portal/auto-sync-all', { method: 'POST' });
        await loadAll();
        toast('Auto-sync complete: +' + (r.catalog ? r.catalog.autoAddedCount : 0) + ' new runtime versions');
      } catch (e) { toast(e.message); }
    });
    document.getElementById('btn-quick-hb').addEventListener('click', () => sendHeartbeat());

    async function loadAll() {
      const [stateRes, telRes] = await Promise.all([api('/api/state'), api('/api/telemetry')]);
      STATE = stateRes;
      renderAll(telRes);
    }

    async function loadSystemInspect() {
      try {
        const [ports, procs] = await Promise.all([api('/api/system/ports'), api('/api/system/processes')]);
        document.getElementById('overview-ports-box').innerHTML = ports.length
          ? ('Listening TCP Ports: ' + ports.slice(0, 14).map((p) => '<span class="pill info">' + esc(p.localAddress + ':' + p.port) + '</span>').join(' '))
          : 'No listening TCP ports reported.';
        document.getElementById('proc-tbody').innerHTML = procs.slice(0, 12).map((pr) =>
          '<tr><td>' + esc(pr.pid) + '</td><td>' + esc(pr.command) + '</td><td>' + esc(pr.cpuPct) + '%</td><td>' + esc(pr.memPct) + '%</td><td><button class="sm danger" onclick="killProc(' + pr.pid + ')">Term</button></td></tr>'
        ).join('');
      } catch {}
    }
    async function killProc(pid) {
      try {
        await api('/api/system/processes/' + pid + '/kill', { method: 'POST', body: JSON.stringify({ signal: 'SIGTERM' }) });
        toast('Sent SIGTERM to ' + pid);
        loadSystemInspect();
      } catch (e) { toast(e.message); }
    }

    function fillTenantSelect(selectId) {
      const sel = document.getElementById(selectId);
      if (!sel || !STATE) return;
      sel.innerHTML = STATE.tenants.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.name) + ' (' + esc(t.status) + ')</option>').join('');
    }
    function fillPlanSelect(selectId) {
      const sel = document.getElementById(selectId);
      if (!sel || !STATE) return;
      sel.innerHTML = STATE.plans.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + ' ($' + esc(p.priceMonthly) + '/mo)</option>').join('');
    }

    function renderAll(tel) {
      if (!STATE) return;
      const s = STATE;
      document.getElementById('sb-panel-name').textContent = s.panelSettings.panelName;
      document.getElementById('sb-node-name').textContent = s.panelSettings.hostname;
      document.getElementById('hdr-exec-mode').textContent = 'mode: ' + s.panelSettings.execMode;
      document.getElementById('nav-sites-count').textContent = String(s.sites.length);
      document.getElementById('nav-dns-count').textContent = String((s.dnsZones || []).length);
      document.getElementById('nav-svc-count').textContent = String(s.services.filter((x) => x.status === 'running').length) + '/' + String(s.services.length);
      document.getElementById('nav-db-count').textContent = String(s.databases.length);
      document.getElementById('nav-inv-count').textContent = String(s.invoices.filter((i) => i.status !== 'paid').length);
      document.getElementById('nav-plg-count').textContent = String(s.plugins.filter((p) => p.installed).length);

      const lic = s.portal.entitlement;
      const licBadge = document.getElementById('nav-lic-badge');
      licBadge.textContent = (lic.plan || 'community').toUpperCase();
      licBadge.className = 'pill ' + (lic.valid ? 'ok' : 'warn');
      document.getElementById('hdr-portal-status').textContent = s.portal.lastSyncAt ? 'Portal synced' : 'Portal: local';

      const upgradableSvcs = s.services.filter((svc) => svc.updateAvailable && svc.latestAvailableVersion);
      const bannerEl = document.getElementById('update-banner');
      if (s.panelSettings.panelUpdateAvailable || upgradableSvcs.length > 0) {
        const msgs = [];
        if (s.panelSettings.panelUpdateAvailable) {
          msgs.push('<strong>Cloud Panel Update Available:</strong> v' + esc(s.panelSettings.panelVersion) + ' &rarr; v' + esc(s.panelSettings.latestPanelVersion || '') + (s.panelSettings.panelUpdateUrl ? ' (<a href="' + esc(s.panelSettings.panelUpdateUrl) + '" target="_blank">Download</a>)' : ''));
        }
        if (upgradableSvcs.length > 0) {
          msgs.push('<strong>' + upgradableSvcs.length + ' Runtime Update(s) Ready:</strong> ' + upgradableSvcs.map((u) => esc(u.app + ' -> ' + u.latestAvailableVersion)).join(', '));
        }
        bannerEl.innerHTML = '<div class="row" style="justify-content:space-between;"><div>' + msgs.join(' &nbsp;|&nbsp; ') + '</div><div class="row"><button class="sm success" onclick="upgradeAllServices()">1-Click Upgrade Runtimes</button><button class="sm" onclick="switchTab(\\'services\\')">View</button></div></div>';
        bannerEl.classList.remove('hidden');
      } else {
        bannerEl.classList.add('hidden');
      }

      if (tel) {
        document.getElementById('telemetry-cards').innerHTML = [
          { title: 'CPU Cores / Load', val: tel.cpu.cores + ' vCPU · ' + tel.cpu.load1m.toFixed(2), pct: Math.min(100, Math.round(tel.cpu.load1m * 25)), sub: tel.platform },
          { title: 'Memory Usage', val: tel.memory.usedPct + '%', pct: tel.memory.usedPct, sub: tel.memory.usedMb + ' / ' + tel.memory.totalMb + ' MB' },
          { title: 'Disk Storage', val: tel.disk.usedPct + '%', pct: tel.disk.usedPct, sub: tel.disk.usedGb + ' / ' + tel.disk.totalGb + ' GB' },
          { title: 'Clients / Websites', val: tel.counts.tenants + ' / ' + tel.counts.sites, pct: 100, sub: 'Running Svcs: ' + tel.counts.servicesRunning + '/' + tel.counts.servicesTotal }
        ].map((c) => '<div class="card"><div class="muted">' + esc(c.title) + '</div><div class="metric-val">' + esc(c.val) + '</div><div class="bar"><span style="width:' + c.pct + '%"></span></div><div class="muted" style="margin-top:6px;">' + esc(c.sub) + '</div></div>').join('');
      }

      document.getElementById('overview-license-box').innerHTML =
        '<div class="row"><span class="pill ' + (lic.valid ? 'ok' : 'warn') + '">Plan: ' + esc(lic.plan) + ' (' + (lic.valid ? 'verified' : 'unverified') + ')</span>' +
        '<span class="pill ' + (lic.proPluginsEnabled ? 'pro' : '') + '">Pro Plugins: ' + (lic.proPluginsEnabled ? 'Unlocked' : 'Locked') + '</span></div>' +
        '<div class="muted" style="margin-top:8px;">Portal: <code>' + esc(s.portal.apiUrl) + '</code> · Max Sites: ' + esc(lic.maxDomains) + ' · Max Tenants: ' + esc(lic.maxTenants) + '</div>';

      document.getElementById('overview-audit-tbody').innerHTML = s.auditLogs.slice(0, 8).map((a) =>
        '<tr><td>' + esc(a.createdAt.slice(0, 19).replace('T', ' ')) + '</td><td>' + esc(a.actor) + '</td><td><code>' + esc(a.action) + '</code></td><td>' + esc(a.target || '') + '</td></tr>'
      ).join('');
      document.getElementById('full-audit-tbody').innerHTML = s.auditLogs.map((a) =>
        '<tr><td>' + esc(a.createdAt.slice(0, 19).replace('T', ' ')) + '</td><td>' + esc(a.actor) + '</td><td>' + esc(a.role) + '</td><td><code>' + esc(a.action) + '</code></td><td>' + esc(a.target || '') + '</td></tr>'
      ).join('');

      ['site-tenant', 'dns-tenant', 'mail-tenant', 'db-tenant', 'ftp-tenant', 'ord-tenant', 'tkt-tenant'].forEach(fillTenantSelect);
      ['ten-plan', 'ord-plan'].forEach(fillPlanSelect);

      document.getElementById('sites-tbody').innerHTML = s.sites.map((site) => {
        const tenantName = (s.tenants.find((t) => t.id === site.tenantId) || {}).name || site.tenantId;
        return '<tr>' +
          '<td><strong>' + esc(site.domain) + '</strong><div class="muted">' + esc(site.docRoot) + '</div></td>' +
          '<td>' + esc(tenantName) + '</td>' +
          '<td>' + esc(site.webServer) + ' · ' + esc(site.runtimeType) + ' ' + esc(site.phpVersion || '') + '</td>' +
          '<td>' + (site.sslEnabled ? '<span class="pill ok">HTTPS</span>' : '<span class="pill warn">HTTP</span>') + '</td>' +
          '<td><span class="pill ' + (site.status === 'active' ? 'ok' : 'danger') + '">' + esc(site.status) + '</span></td>' +
          '<td class="row">' +
            '<button class="sm" onclick="openVhostEditor(\\'' + esc(site.id) + '\\')">Vhost Edit</button>' +
            '<button class="sm primary" onclick="openDeployAppModal(\\'' + esc(site.id) + '\\', \\'' + esc(site.domain) + '\\')">1-Click App</button>' +
            '<button class="sm" onclick="issueSsl(\\'' + esc(site.id) + '\\')">SSL</button>' +
            '<button class="sm danger" onclick="deleteSite(\\'' + esc(site.id) + '\\')">Del</button>' +
          '</td></tr>';
      }).join('');

      document.getElementById('dns-tbody').innerHTML = (s.dnsZones || []).map((z) =>
        '<tr><td><strong>' + esc(z.domain) + '</strong><div class="muted">' + esc(z.nameservers.join(', ')) + '</div></td>' +
        '<td>' + esc(z.records.length) + ' records</td>' +
        '<td class="row"><button class="sm" onclick="openDnsRecordsModal(\\'' + esc(z.id) + '\\')">Records</button><button class="sm" onclick="viewBindZone(\\'' + esc(z.id) + '\\')">BIND</button><button class="sm danger" onclick="deleteDnsZone(\\'' + esc(z.id) + '\\')">Del</button></td></tr>'
      ).join('');

      document.getElementById('mail-tbody').innerHTML = (s.emailAccounts || []).map((m) =>
        '<tr><td><strong>' + esc(m.address) + '</strong></td><td>' + esc(m.domain) + '</td><td>' + esc(m.quotaMb) + ' MB</td><td><span class="pill ok">' + esc(m.status) + '</span></td><td><button class="sm danger" onclick="deleteMail(\\'' + esc(m.id) + '\\')">Del</button></td></tr>'
      ).join('');

      document.getElementById('services-tbody').innerHTML = s.services.map((svc) => {
        const opts = (svc.availableVersions || []).map((v) => {
          const ver = typeof v === 'string' ? v : v.version;
          return '<option value="' + esc(ver) + '"' + (ver === svc.installedVersion ? ' selected' : '') + '>' + esc(ver) + '</option>';
        }).join('');
        const upgBadge = svc.updateAvailable && svc.latestAvailableVersion
          ? ' <span class="pill warn">Update: ' + esc(svc.latestAvailableVersion) + '</span>'
          : '';
        return '<tr>' +
          '<td><strong>' + esc(svc.displayName || svc.app) + '</strong><div class="muted">' + esc(svc.binaryPath ? ('bin: ' + svc.binaryPath) : svc.category) + ' · ' + esc((svc.availableVersions || []).length) + ' ver</div></td>' +
          '<td>' + esc(svc.installedVersion) + upgBadge + (svc.detectedVersion ? '<div class="muted">' + esc(svc.detectedVersion) + '</div>' : '') + '</td>' +
          '<td><div class="row"><select id="svc-ver-' + esc(svc.id) + '" style="width:105px;">' + opts + '</select><button class="sm" onclick="svcAction(\\'' + esc(svc.id) + '\\', \\'install\\')">Set</button>' +
          (svc.updateAvailable ? '<button class="sm primary" onclick="svcAction(\\'' + esc(svc.id) + '\\', \\'upgrade-latest\\')">Upgrade</button>' : '') +
          '</div></td>' +
          '<td>:' + esc(svc.port || '-') + ' / ' + esc(svc.pid || '-') + '</td>' +
          '<td><span class="pill ' + (svc.status === 'running' ? 'ok' : 'warn') + '">' + esc(svc.status) + '</span></td>' +
          '<td class="row">' +
            '<button class="sm success" onclick="svcAction(\\'' + esc(svc.id) + '\\', \\'start\\')">Start</button>' +
            '<button class="sm warn" onclick="svcAction(\\'' + esc(svc.id) + '\\', \\'restart\\')">Restart</button>' +
            '<button class="sm danger" onclick="svcAction(\\'' + esc(svc.id) + '\\', \\'stop\\')">Stop</button>' +
            '<button class="sm" onclick="viewSvcLogs(\\'' + esc(svc.id) + '\\')">Logs</button>' +
            '<button class="sm" onclick="editSvcConfig(\\'' + esc(svc.id) + '\\')">Conf</button>' +
          '</td></tr>';
      }).join('');

      document.getElementById('db-tbody').innerHTML = s.databases.map((d) =>
        '<tr><td><strong>' + esc(d.name) + '</strong></td><td>' + esc(d.engine) + '</td><td>' + esc(d.username) + '</td><td>' + esc(d.port) + '</td><td class="row"><button class="sm" onclick="dbRotate(\\'' + esc(d.id) + '\\')">Rotate</button> <button class="sm" onclick="dbImport(\\'' + esc(d.id) + '\\')">Import</button> <button class="sm" onclick="dbExport(\\'' + esc(d.id) + '\\')">Export</button> <button class="sm" onclick="dbPma(\\'' + esc(d.id) + '\\')">phpMyAdmin</button> <button class="sm danger" onclick="deleteDb(\\'' + esc(d.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('ftp-tbody').innerHTML = s.ftpAccounts.map((f) =>
        '<tr><td><strong>' + esc(f.username) + '</strong></td><td>' + esc(f.homeDir) + '</td><td>' + esc(f.quotaMb) + ' MB</td><td><span class="pill ok">' + esc(f.status) + '</span></td><td><button class="sm danger" onclick="deleteFtp(\\'' + esc(f.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cron-tbody').innerHTML = s.cronJobs.map((c) =>
        '<tr><td><strong>' + esc(c.name) + '</strong><div class="muted"><code>' + esc(c.command) + '</code></div></td><td><code>' + esc(c.schedule) + '</code></td><td>' + esc(c.lastOutput || 'Never run') + '</td><td class="row"><button class="sm success" onclick="runCron(\\'' + esc(c.id) + '\\')">Run</button><button class="sm danger" onclick="deleteCron(\\'' + esc(c.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('fw-tbody').innerHTML = s.firewallRules.map((r) =>
        '<tr><td>' + esc(r.port) + '</td><td>' + esc(r.protocol) + '</td><td><span class="pill ' + (r.action === 'allow' ? 'ok' : 'danger') + '">' + esc(r.action) + '</span></td><td>' + esc(r.source) + '</td><td><button class="sm danger" onclick="deleteFw(\\'' + esc(r.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('bkp-tbody').innerHTML = s.backups.map((b) =>
        '<tr><td><strong>' + esc(b.label) + '</strong></td><td>' + esc(b.scope) + '</td><td>' + esc(b.sizeKb || 0) + ' KB</td><td class="row">' +
        '<button class="sm" onclick="downloadBkp(\\'' + esc(b.id) + '\\')">Download</button>' +
        (b.fileName ? '<button class="sm warn" onclick="restoreBkp(\\'' + esc(b.id) + '\\')">Restore</button>' : '') +
        '<button class="sm danger" onclick="deleteBkp(\\'' + esc(b.id) + '\\')">Del</button></td></tr>'
      ).join('');

      document.getElementById('plans-tbody').innerHTML = s.plans.map((p) =>
        '<tr><td><strong>' + esc(p.name) + '</strong></td><td>$' + esc(p.priceMonthly) + '/mo</td><td>' + esc(p.maxSites) + ' sites / ' + esc(p.maxDatabases) + ' DBs</td><td><button class="sm danger" onclick="deletePlan(\\'' + esc(p.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('tenants-tbody').innerHTML = s.tenants.map((t) =>
        '<tr><td><strong>' + esc(t.name) + '</strong><div class="muted">' + esc(t.email) + '</div></td><td>' + esc(t.planId) + ' (' + esc(t.diskUsedMb) + ' MB)</td><td><span class="pill ' + (t.status === 'active' ? 'ok' : 'danger') + '">' + esc(t.status) + '</span></td>' +
        '<td><button class="sm ' + (t.status === 'active' ? 'warn' : 'success') + '" onclick="toggleTenant(\\'' + esc(t.id) + '\\', \\'' + (t.status === 'active' ? 'suspend' : 'unsuspend') + '\\')">' + (t.status === 'active' ? 'Suspend' : 'Unsuspend') + '</button></td></tr>'
      ).join('');
      document.getElementById('inv-tbody').innerHTML = s.invoices.map((i) =>
        '<tr><td><strong>' + esc(i.number) + '</strong></td><td>' + esc(i.description) + '</td><td>$' + esc(i.total) + '</td><td><span class="pill ' + (i.status === 'paid' ? 'ok' : (i.status === 'overdue' ? 'danger' : 'warn')) + '">' + esc(i.status) + '</span></td>' +
        '<td class="row"><button class="sm" onclick="viewReceipt(\\'' + esc(i.id) + '\\')">Receipt</button>' + (i.status !== 'paid' ? '<button class="sm success" onclick="payInvoice(\\'' + esc(i.id) + '\\')">Pay & Provision</button>' : '') + '</td></tr>'
      ).join('');
      document.getElementById('tkt-tbody').innerHTML = s.tickets.map((t) =>
        '<tr><td><strong>' + esc(t.subject) + '</strong></td><td>' + esc(t.department) + '</td><td><span class="pill ' + (t.status === 'closed' ? '' : (t.status === 'answered' ? 'ok' : 'warn')) + '">' + esc(t.status) + '</span></td><td>' + esc(t.messages.length) + '</td><td><button class="sm" onclick="openTicketModal(\\'' + esc(t.id) + '\\')">Reply</button></td></tr>'
      ).join('');

      document.getElementById('plugins-tbody').innerHTML = s.plugins.map((p) => {
        const tierClass = p.tier === 'free' ? 'ok' : 'pro';
        return '<tr><td><strong>' + esc(p.name) + '</strong><div class="muted">' + esc(p.description) + '</div></td><td>' + esc(p.category) + '</td><td><span class="pill ' + tierClass + '">' + esc(p.tier) + '</span></td><td>' + esc(p.version) + '</td><td><span class="pill ' + (p.enabled ? 'ok' : (p.installed ? 'warn' : '')) + '">' + (p.installed ? (p.enabled ? 'Enabled' : 'Disabled') : 'Available') + '</span></td>' +
          '<td class="row">' +
            (!p.installed
              ? '<button class="sm primary" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'install\\')">Install</button>'
              : (p.enabled ? '<button class="sm success" onclick="execPlugin(\\'' + esc(p.slug) + '\\')">Run Tool</button>' : '') +
                '<button class="sm" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'toggle\\')">' + (p.enabled ? 'Disable' : 'Enable') + '</button>' +
                '<button class="sm danger" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'uninstall\\')">Uninstall</button>') +
          '</td></tr>';
      }).join('');

      document.getElementById('ptl-url').value = s.portal.apiUrl || '';
      document.getElementById('ptl-key').value = s.portal.apiKey || '';
      document.getElementById('ptl-lic').value = s.portal.licenseCode || '';
      document.getElementById('set-panel-name').value = s.panelSettings.panelName;
      document.getElementById('set-node-name').value = s.panelSettings.hostname;
      document.getElementById('set-exec').value = s.panelSettings.execMode;
      document.getElementById('set-ws').value = s.panelSettings.defaultWebServer;
      document.getElementById('set-php').value = s.panelSettings.defaultPhpVersion;
      document.getElementById('set-waf').checked = Boolean(s.panelSettings.wafEnabled);
      document.getElementById('set-f2b').checked = Boolean(s.panelSettings.fail2banEnabled);
      document.getElementById('set-autosync').checked = s.panelSettings.autoSyncCatalog !== false;
      document.getElementById('set-autoadd').checked = s.panelSettings.autoAddNewVersions !== false;
    }

    document.getElementById('form-add-site').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/hosting/sites', {
          method: 'POST',
          body: JSON.stringify({
            domain: document.getElementById('site-domain').value,
            tenantId: document.getElementById('site-tenant').value,
            webServer: document.getElementById('site-webserver').value,
            runtimeType: document.getElementById('site-runtime').value,
            phpVersion: document.getElementById('site-php').value,
            proxyTarget: document.getElementById('site-proxy').value,
            sslEnabled: document.getElementById('site-ssl').value === '1',
            forceHttps: document.getElementById('site-ssl').value === '1'
          })
        });
        toast('Website deployed: ' + res.domain);
        document.getElementById('site-domain').value = '';
        await loadAll();
      } catch (err) { toast(err.message); }
    });

    async function issueSsl(id) {
      try {
        const r = await api('/api/hosting/sites/' + encodeURIComponent(id) + '/ssl', { method: 'POST', body: JSON.stringify({ issuer: 'letsencrypt', forceHttps: true }) });
        toast('SSL issued (' + (r.certificate ? r.certificate.method : 'ok') + ')');
        await loadAll();
      } catch (err) { toast(err.message); }
    }
    async function deleteSite(id) { await api('/api/hosting/sites/' + encodeURIComponent(id), { method: 'DELETE' }); toast('Website deleted'); await loadAll(); }
    async function openVhostEditor(id) {
      const data = await api('/api/hosting/sites/' + encodeURIComponent(id) + '/vhost');
      openModal('Vhost Editor — ' + data.domain,
        '<p class="muted">File: <code>' + esc(data.vhostPath) + '</code></p>' +
        '<textarea id="vhost-edit-ta" rows="12">' + esc(data.content) + '</textarea>' +
        '<div class="row" style="margin-top:10px;"><button class="primary" onclick="saveVhostConfig(\\'' + esc(id) + '\\')">Save Vhost</button></div>'
      );
    }
    async function saveVhostConfig(id) {
      await api('/api/hosting/sites/' + encodeURIComponent(id) + '/vhost', { method: 'PUT', body: JSON.stringify({ content: document.getElementById('vhost-edit-ta').value }) });
      closeModal();
      toast('VirtualHost saved');
    }
    function openDeployAppModal(id, domain) {
      openModal('One-Click App Deployer — ' + domain,
        '<div class="grid" style="gap:10px;">' +
        '<select id="deploy-tpl"><option value="wordpress">WordPress Starter (PHP)</option><option value="laravel">Laravel Public Skeleton (PHP)</option><option value="node-api">Node.js HTTP API</option><option value="python-wsgi">Python WSGI App</option><option value="static-landing">Static HTML Landing</option></select>' +
        '<button class="primary" onclick="deployAppTemplate(\\'' + esc(id) + '\\')">Deploy App Files</button></div>'
      );
    }
    async function deployAppTemplate(id) {
      const tpl = document.getElementById('deploy-tpl').value;
      const r = await api('/api/hosting/sites/' + encodeURIComponent(id) + '/deploy-app', { method: 'POST', body: JSON.stringify({ template: tpl }) });
      closeModal();
      toast('Deployed ' + tpl + ': ' + r.deployedFiles.join(', '));
      await loadAll();
    }

    document.getElementById('form-add-dns').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/dns/zones', { method: 'POST', body: JSON.stringify({ domain: document.getElementById('dns-domain').value, ipAddress: document.getElementById('dns-ip').value, tenantId: document.getElementById('dns-tenant').value }) });
        toast('DNS zone created');
        await loadAll();
      } catch (err) { toast(err.message); }
    });
    async function deleteDnsZone(id) { await api('/api/dns/zones/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function viewBindZone(id) {
      const res = await fetch('/api/dns/zones/' + encodeURIComponent(id) + '/bind');
      openModal('BIND RFC-1035 Zone File', '<pre>' + esc(await res.text()) + '</pre>');
    }
    function openDnsRecordsModal(id) {
      const z = (STATE.dnsZones || []).find((x) => x.id === id);
      if (!z) return;
      const rows = z.records.map((r) => '<tr><td>' + esc(r.type) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.value) + '</td><td><button class="sm danger" onclick="delDnsRec(\\'' + esc(z.id) + '\\', \\'' + esc(r.id) + '\\')">Del</button></td></tr>').join('');
      openModal('DNS Records — ' + z.domain,
        '<div class="form-grid" style="margin-bottom:10px;"><select id="rec-type"><option>A</option><option>AAAA</option><option>CNAME</option><option>MX</option><option>TXT</option></select><input id="rec-name" placeholder="@ or www" /><input id="rec-val" placeholder="127.0.0.1" /><button class="sm primary" onclick="addDnsRec(\\'' + esc(z.id) + '\\')">Add</button></div>' +
        '<table><thead><tr><th>Type</th><th>Name</th><th>Value</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
      );
    }
    async function addDnsRec(id) {
      await api('/api/dns/zones/' + encodeURIComponent(id) + '/records', { method: 'POST', body: JSON.stringify({ type: document.getElementById('rec-type').value, name: document.getElementById('rec-name').value, value: document.getElementById('rec-val').value }) });
      await loadAll();
      openDnsRecordsModal(id);
    }
    async function delDnsRec(id, recId) {
      await api('/api/dns/zones/' + encodeURIComponent(id) + '/records/' + encodeURIComponent(recId), { method: 'DELETE' });
      await loadAll();
      openDnsRecordsModal(id);
    }

    document.getElementById('form-add-mail').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/email/accounts', { method: 'POST', body: JSON.stringify({ address: document.getElementById('mail-addr').value, password: document.getElementById('mail-pass').value, quotaMb: Number(document.getElementById('mail-quota').value), tenantId: document.getElementById('mail-tenant').value }) });
        toast('Email account created');
        await loadAll();
      } catch (err) { toast(err.message); }
    });
    async function deleteMail(id) { await api('/api/email/accounts/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    async function syncServices() { const r = await api('/api/services/sync', { method: 'POST' }); toast(r.ok ? ('Services synced: +' + (r.autoAddedCount || 0) + ' new') : 'Synced offline'); await loadAll(); }
    async function detectServiceUpdates(autoAdd) {
      toast(autoAdd ? 'Detecting & auto-adding latest runtime versions...' : 'Detecting runtime updates...');
      const r = await api('/api/services/detect-updates', { method: 'POST', body: JSON.stringify({ autoAdd: Boolean(autoAdd) }) });
      await loadAll();
      toast(autoAdd ? ('Auto-added +' + (r.autoAddedCount || 0) + ' new versions (' + (r.upgradableServices || []).length + ' upgradable)') : ('Detected ' + (r.newVersions || []).length + ' new catalog versions'));
    }
    async function upgradeAllServices() {
      const r = await api('/api/services/upgrade-all', { method: 'POST' });
      await loadAll();
      toast('Upgraded ' + (r.upgraded || []).length + ' runtimes to latest');
    }
    async function probeHostBinaries() { const r = await api('/api/services/probe', { method: 'POST' }); toast('Probed ' + r.probed.filter((x) => x.found).length + ' binaries on host'); await loadAll(); }
    async function svcAction(id, action) {
      try {
        const verEl = document.getElementById('svc-ver-' + id);
        await api('/api/services/' + encodeURIComponent(id) + '/' + action, { method: 'POST', body: JSON.stringify({ version: verEl ? verEl.value : undefined }) });
        toast('Service ' + id + ': ' + action);
        await loadAll();
      } catch (err) { toast(err.message); }
    }
    async function viewSvcLogs(id) {
      const r = await api('/api/services/' + encodeURIComponent(id) + '/logs');
      openModal('Service Logs — ' + r.app, '<pre>' + esc(r.logs) + '</pre>');
    }
    async function editSvcConfig(id) {
      const r = await api('/api/services/' + encodeURIComponent(id) + '/config');
      openModal('Config Editor — ' + r.app, '<p class="muted">' + esc(r.path) + '</p><textarea id="svc-cfg-ta" rows="12">' + esc(r.content) + '</textarea><div style="margin-top:8px;"><button class="primary" onclick="saveSvcCfg(\\'' + esc(id) + '\\')">Save Config</button></div>');
    }
    async function saveSvcCfg(id) {
      await api('/api/services/' + encodeURIComponent(id) + '/config', { method: 'PUT', body: JSON.stringify({ content: document.getElementById('svc-cfg-ta').value }) });
      closeModal();
      toast('Service config saved');
    }

    async function loadContainers() {
      try {
        const res = await api('/api/docker/containers');
        document.getElementById('docker-daemon-info').textContent = res.dockerAvailable ? ('Docker Engine detected: ' + (res.dockerVersion || 'ready')) : 'Docker daemon not present; using Sandbox Container Registry';
        const list = [...(res.live || []), ...(res.managed || [])];
        document.getElementById('cnt-tbody').innerHTML = list.map((c) =>
          '<tr><td><strong>' + esc(c.name) + '</strong><div class="muted">' + esc(c.runtime) + '</div></td><td>' + esc(c.image) + '</td><td>' + esc(c.ports) + '</td><td><span class="pill ' + (c.status === 'running' ? 'ok' : 'warn') + '">' + esc(c.status) + '</span></td>' +
          '<td class="row"><button class="sm success" onclick="cntAct(\\'' + esc(c.id) + '\\', \\'start\\')">Start</button><button class="sm danger" onclick="cntAct(\\'' + esc(c.id) + '\\', \\'stop\\')">Stop</button><button class="sm" onclick="cntAct(\\'' + esc(c.id) + '\\', \\'remove\\')">Del</button></td></tr>'
        ).join('');
      } catch {}
    }
    document.getElementById('form-add-cnt').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/docker/containers', { method: 'POST', body: JSON.stringify({ name: document.getElementById('cnt-name').value, image: document.getElementById('cnt-image').value, ports: document.getElementById('cnt-ports').value }) });
      loadContainers();
    });
    async function cntAct(id, action) {
      await api('/api/docker/containers/' + encodeURIComponent(id) + '/' + action, { method: 'POST' });
      loadContainers();
    }
    document.getElementById('form-terminal').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cmd = document.getElementById('term-cmd').value;
      const res = await api('/api/system/terminal', { method: 'POST', body: JSON.stringify({ command: cmd }) });
      document.getElementById('term-out').textContent = '$ ' + cmd + ' [' + res.mode + ', exit ' + res.exitCode + ', ' + res.durationMs + 'ms]\\n' + (res.stdout || '') + (res.stderr ? ('\\nSTDERR:\\n' + res.stderr) : '');
    });

    document.getElementById('form-add-db').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/hosting/databases', { method: 'POST', body: JSON.stringify({ engine: document.getElementById('db-engine').value, name: document.getElementById('db-name').value, username: document.getElementById('db-user').value, tenantId: document.getElementById('db-tenant').value }) });
        toast('DB created (' + res.name + '), pw: ' + res.generatedPassword);
        await loadAll();
      } catch (err) { toast(err.message); }
    });
    async function deleteDb(id) { await api('/api/hosting/databases/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function dbRotate(id) { if (!confirm('Rotate this database password?')) return; try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ rotatePassword: true }) }); toast('New password: ' + (r.generatedPassword || '(rotated)')); await loadAll(); } catch (e) { toast(e.message); } }
    async function dbImport(id) { const sql = prompt('Paste SQL to import:'); if (!sql) return; try { const b64 = btoa(unescape(encodeURIComponent(sql))); await api('/api/hosting/databases/' + encodeURIComponent(id) + '/import', { method: 'POST', body: JSON.stringify({ sqlBase64: b64 }) }); toast('SQL imported'); } catch (e) { toast(e.message); } }
    async function dbExport(id) { try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/export'); if (r.sqlBase64) { const blob = new Blob([decodeURIComponent(escape(atob(r.sqlBase64)))], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.filename || 'db.sql'; a.click(); } else { toast('Export unavailable'); } } catch (e) { toast(e.message); } }
    async function dbPma(id) { try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/phpmyadmin'); window.open(r.url, '_blank'); } catch (e) { toast(e.message); } }
    document.getElementById('form-add-ftp').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/hosting/ftp', { method: 'POST', body: JSON.stringify({ username: document.getElementById('ftp-user').value, password: document.getElementById('ftp-pass').value, quotaMb: Number(document.getElementById('ftp-quota').value), tenantId: document.getElementById('ftp-tenant').value }) });
        await loadAll();
      } catch (err) { toast(err.message); }
    });
    async function deleteFtp(id) { await api('/api/hosting/ftp/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    async function loadFiles(relPath) {
      if (typeof relPath === 'string') { CURRENT_DIR = relPath; document.getElementById('fm-path').value = relPath; }
      else { CURRENT_DIR = document.getElementById('fm-path').value.trim(); }
      try {
        const res = await api('/api/hosting/files?path=' + encodeURIComponent(CURRENT_DIR));
        if (res.kind === 'file') {
          EDITING_FILE = res.path;
          document.getElementById('fm-editing-path').textContent = res.path;
          document.getElementById('fm-editor').value = res.content || '';
          document.getElementById('fm-editor-box').classList.remove('hidden');
          return;
        }
        document.getElementById('fm-tbody').innerHTML = (res.entries || []).map((ent) => {
          const next = CURRENT_DIR ? (CURRENT_DIR.replace(/\\/$/, '') + '/' + ent.name) : ent.name;
          const actions = (ent.kind === 'file' ? '<button class="sm" onclick="fmEdit(\\'' + esc(next) + '\\')">Edit</button> <button class="sm" onclick="window.open(\\'/api/hosting/files/download?path=' + encodeURIComponent(next) + '\\', \\'_blank\\')">Download</button> ' : '') +
            '<button class="sm" onclick="fmRename(\\'' + esc(next) + '\\')">Rename</button> ' +
            '<button class="sm" onclick="fmCopy(\\'' + esc(next) + '\\')">Copy</button> ' +
            '<button class="sm" onclick="fmChmod(\\'' + esc(next) + '\\')">Perm</button> ' +
            '<button class="sm danger" onclick="fmDelete(\\'' + esc(next) + '\\')">Del</button>';
          return '<tr><td><a href="#" onclick="loadFiles(\\'' + esc(next) + '\\');return false;">' + (ent.kind === 'dir' ? '[DIR] ' : '') + esc(ent.name) + '</a></td><td>' + esc(ent.kind) + '</td><td>' + esc(ent.size) + ' B</td><td>' + actions + '</td></tr>';
        }).join('');
      } catch (err) { toast(err.message); }
    }
    function fmUp() { const parts = CURRENT_DIR.split('/').filter(Boolean); parts.pop(); loadFiles(parts.join('/')); }
    async function fmMkdir() { const n = document.getElementById('fm-new-name').value.trim(); if (!n) return; await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: CURRENT_DIR ? (CURRENT_DIR + '/' + n) : n, mkdir: true }) }); loadFiles(CURRENT_DIR); }
    async function fmNewFile() { const n = document.getElementById('fm-new-name').value.trim(); if (!n) return; await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: CURRENT_DIR ? (CURRENT_DIR + '/' + n) : n, content: '' }) }); loadFiles(CURRENT_DIR); }
    async function fmEdit(path) {
      try {
        const res = await api('/api/hosting/files?path=' + encodeURIComponent(path));
        if (res.kind !== 'file') { await loadFiles(path); return; }
        if (res.binary) { toast('Binary file — download it instead of editing', 'warn'); return; }
        if (res.editable === false) { toast('File is too large for the inline editor', 'warn'); return; }
        EDITING_FILE = res.path;
        document.getElementById('fm-editing-path').textContent = '/' + res.path;
        document.getElementById('fm-editor').value = res.content || '';
        document.getElementById('fm-editor-box').classList.remove('hidden');
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function fmRename(rel) {
      const to = prompt('New relative path:', rel);
      if (!to || to === rel) return;
      try { await api('/api/hosting/files/rename', { method: 'POST', body: JSON.stringify({ from: rel, to: to.trim() }) }); toast('Renamed', 'ok'); await loadFiles(CURRENT_DIR); }
      catch (err) { toast(err.message, 'danger'); }
    }
    async function fmCopy(rel) {
      const to = prompt('Destination relative path:', rel + '.copy');
      if (!to) return;
      try { await api('/api/hosting/files/copy', { method: 'POST', body: JSON.stringify({ from: rel, to: to.trim() }) }); toast('Copied', 'ok'); await loadFiles(CURRENT_DIR); }
      catch (err) { toast(err.message, 'danger'); }
    }
    async function fmChmod(rel) {
      const mode = prompt('Octal mode (example 644 or 755):', '644');
      if (!mode) return;
      try { await api('/api/hosting/files/chmod', { method: 'POST', body: JSON.stringify({ path: rel, mode: mode.trim() }) }); toast('Permissions updated', 'ok'); await loadFiles(CURRENT_DIR); }
      catch (err) { toast(err.message, 'danger'); }
    }
    async function fmSaveFile() { if (!EDITING_FILE) return; await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: EDITING_FILE, content: document.getElementById('fm-editor').value }) }); toast('Saved ' + EDITING_FILE); }
    async function fmDelete(rel) { await api('/api/hosting/files?path=' + encodeURIComponent(rel), { method: 'DELETE' }); loadFiles(CURRENT_DIR); }
    async function fmInfo() { try { const r = await api('/api/hosting/files/info?path=' + encodeURIComponent(CURRENT_DIR)); toast('Info: ' + r.kind + ' · ' + r.sizeMb + ' MB · ' + r.fileCount + ' files / ' + r.dirCount + ' dirs · mode ' + r.mode); } catch (e) { toast(e.message); } }
    async function fmZip() { const name = prompt('Archive name (e.g. backup.zip):', 'archive.zip'); if (!name) return; try { await api('/api/hosting/files/zip', { method: 'POST', body: JSON.stringify({ path: CURRENT_DIR, name }) }); toast('Zipped ' + (CURRENT_DIR || 'root')); loadFiles(CURRENT_DIR); } catch (e) { toast(e.message); } }
    async function fmUnzip() { const arc = prompt('Archive path to extract (relative):', ''); if (!arc) return; const dest = prompt('Extract into (relative, empty = same dir):', '') || ''; try { await api('/api/hosting/files/unzip', { method: 'POST', body: JSON.stringify({ path: arc, dest }) }); toast('Extracted ' + arc); loadFiles(CURRENT_DIR); } catch (e) { toast(e.message); } }
    async function fmMove() { const to = prompt('Move current path to (relative):', ''); if (!to) return; try { await api('/api/hosting/files/move', { method: 'POST', body: JSON.stringify({ from: CURRENT_DIR, to }) }); toast('Moved to ' + to); loadFiles(to); } catch (e) { toast(e.message); } }

    document.getElementById('form-add-cron').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/hosting/cron', { method: 'POST', body: JSON.stringify({ name: document.getElementById('cron-name').value, schedule: document.getElementById('cron-sched').value, command: document.getElementById('cron-cmd').value }) });
      await loadAll();
    });
    async function runCron(id) { const r = await api('/api/hosting/cron/' + encodeURIComponent(id) + '/run', { method: 'POST' }); toast('Cron finished: ' + r.lastStatus); await loadAll(); }
    async function deleteCron(id) { await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    document.getElementById('form-add-fw').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/security/firewall', { method: 'POST', body: JSON.stringify({ port: document.getElementById('fw-port').value, protocol: document.getElementById('fw-proto').value, action: document.getElementById('fw-action').value, source: document.getElementById('fw-src').value }) });
      await loadAll();
    });
    async function deleteFw(id) { await api('/api/security/firewall/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    document.getElementById('form-add-bkp').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/backups', { method: 'POST', body: JSON.stringify({ scope: document.getElementById('bkp-scope').value, label: document.getElementById('bkp-label').value }) });
      toast('Verified backup archive created');
      await loadAll();
    });
    function downloadBkp(id) { window.open('/api/backups/' + encodeURIComponent(id) + '/download', '_blank'); }
    async function restoreBkp(id) { await api('/api/backups/' + encodeURIComponent(id) + '/restore', { method: 'POST' }); toast('Snapshot restored & verified'); await loadAll(); }
    async function deleteBkp(id) { await api('/api/backups/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    function exportState() { window.open('/api/export', '_blank'); }

    document.getElementById('form-add-plan').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/billing/plans', { method: 'POST', body: JSON.stringify({ name: document.getElementById('plan-name').value, priceMonthly: Number(document.getElementById('plan-price').value), maxSites: Number(document.getElementById('plan-sites').value), maxDatabases: Number(document.getElementById('plan-dbs').value) }) });
      await loadAll();
    });
    async function deletePlan(id) { await api('/api/billing/plans/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    document.getElementById('form-add-tenant').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/billing/tenants', { method: 'POST', body: JSON.stringify({ name: document.getElementById('ten-name').value, email: document.getElementById('ten-email').value, username: document.getElementById('ten-user').value, password: document.getElementById('ten-pass').value, planId: document.getElementById('ten-plan').value }) });
        toast('Tenant created');
        await loadAll();
      } catch (err) { toast(err.message); }
    });
    async function toggleTenant(id, action) { await api('/api/billing/tenants/' + encodeURIComponent(id) + '/' + action, { method: 'POST' }); await loadAll(); }
    async function recalcDiskUsage() { await api('/api/billing/recalc-usage', { method: 'POST' }); toast('Disk quotas recalculated'); await loadAll(); }
    document.getElementById('form-add-order').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/billing/orders', { method: 'POST', body: JSON.stringify({ tenantId: document.getElementById('ord-tenant').value, planId: document.getElementById('ord-plan').value, domain: document.getElementById('ord-domain').value }) });
      toast('Order & invoice generated');
      await loadAll();
    });
    function viewReceipt(id) { window.open('/api/billing/invoices/' + encodeURIComponent(id) + '/receipt', '_blank'); }
    async function payInvoice(id) {
      const r = await api('/api/billing/invoices/' + encodeURIComponent(id) + '/pay', { method: 'POST', body: JSON.stringify({ paymentMethod: 'manual-admin' }) });
      toast(r.provisionedSite ? ('Paid & provisioned ' + r.provisionedSite.domain) : 'Invoice paid');
      await loadAll();
    }
    async function runLifecycle() { const r = await api('/api/billing/run-lifecycle', { method: 'POST' }); toast('Lifecycle checked: suspended ' + (r.suspended || 0)); await loadAll(); }

    document.getElementById('form-add-ticket').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/billing/tickets', { method: 'POST', body: JSON.stringify({ tenantId: document.getElementById('tkt-tenant').value, subject: document.getElementById('tkt-subject').value, message: document.getElementById('tkt-msg').value }) });
      await loadAll();
    });
    function openTicketModal(id) {
      const t = STATE.tickets.find((x) => x.id === id);
      if (!t) return;
      const thread = t.messages.map((m) => '<div class="card" style="margin-bottom:8px;"><strong>' + esc(m.sender) + ' (' + esc(m.role) + ')</strong><div class="muted">' + esc(m.createdAt) + '</div><div>' + esc(m.body) + '</div></div>').join('');
      openModal('Ticket: ' + t.subject, thread + '<div class="grid" style="gap:8px;margin-top:10px;"><textarea id="tkt-reply-text" rows="3"></textarea><select id="tkt-reply-status"><option value="answered">Answered</option><option value="closed">Closed</option></select><button class="primary" onclick="sendTicketReply(\\'' + esc(t.id) + '\\')">Send Reply</button></div>');
    }
    async function sendTicketReply(id) {
      await api('/api/billing/tickets/' + encodeURIComponent(id) + '/reply', { method: 'POST', body: JSON.stringify({ message: document.getElementById('tkt-reply-text').value, status: document.getElementById('tkt-reply-status').value }) });
      closeModal();
      await loadAll();
    }

    async function syncPlugins() { const r = await api('/api/plugins/sync', { method: 'POST' }); toast(r.ok ? 'Plugins synced from Portal' : 'Synced offline'); await loadAll(); }
    async function pluginAct(slug, action) { try { await api('/api/plugins/' + encodeURIComponent(slug) + '/' + action, { method: 'POST' }); toast('Plugin ' + slug + ': ' + action); await loadAll(); } catch (err) { toast(err.message); } }
    async function execPlugin(slug) {
      try {
        const res = await api('/api/plugins/' + encodeURIComponent(slug) + '/execute', { method: 'POST', body: JSON.stringify({}) });
        openModal('Plugin Output — ' + slug, '<pre>' + esc(JSON.stringify(res, null, 2)) + '</pre>');
        await loadAll();
      } catch (err) { toast(err.message); }
    }

    document.getElementById('form-portal-cfg').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/portal/config', { method: 'PATCH', body: JSON.stringify({ apiUrl: document.getElementById('ptl-url').value, apiKey: document.getElementById('ptl-key').value, licenseCode: document.getElementById('ptl-lic').value }) });
      toast('Portal config saved');
      await loadAll();
    });
    async function pingPortal() { const r = await api('/api/portal/ping', { method: 'POST' }); document.getElementById('ptl-result').textContent = JSON.stringify(r, null, 2); toast(r.ok ? 'Portal reachable' : 'Portal unreachable'); }
    async function verifyLicense() {
      const r = await api('/api/portal/license/verify', { method: 'POST' });
      const out = document.getElementById('ptl-result');
      if (out) out.textContent = JSON.stringify(r, null, 2);
      const ent = r.portal && r.portal.entitlement ? r.portal.entitlement : null;
      toast('License verified: ' + (ent ? (ent.plan + (ent.valid ? ' (active)' : ' (unverified)')) : 'done'));
      await loadAll();
    }
    async function requestActivation() { const r = await api('/api/portal/license/request', { method: 'POST', body: JSON.stringify({ message: document.getElementById('ptl-req-msg').value }) }); document.getElementById('ptl-result').textContent = JSON.stringify(r, null, 2); }
    async function sendHeartbeat() { const r = await api('/api/portal/heartbeat', { method: 'POST' }); const out = document.getElementById('ptl-result'); if (out) out.textContent = JSON.stringify(r, null, 2); toast(r.ok ? 'Heartbeat sent' : 'Heartbeat failed'); await loadAll(); }
    async function checkPanelUpdate() { const r = await api('/api/portal/check-update', { method: 'POST' }); openModal('Panel Update Check', '<pre>' + esc(JSON.stringify(r, null, 2)) + '</pre>'); }

    document.getElementById('form-panel-settings').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          panelName: document.getElementById('set-panel-name').value,
          hostname: document.getElementById('set-node-name').value,
          execMode: document.getElementById('set-exec').value,
          defaultWebServer: document.getElementById('set-ws').value,
          defaultPhpVersion: document.getElementById('set-php').value,
          wafEnabled: document.getElementById('set-waf').checked,
          fail2banEnabled: document.getElementById('set-f2b').checked,
          autoSyncCatalog: document.getElementById('set-autosync').checked,
          autoAddNewVersions: document.getElementById('set-autoadd').checked
        })
      });
      toast('Panel settings updated');
      await loadAll();
    });

    loadAll().then(loadSystemInspect).catch((e) => toast(e.message));
  </script>
</body>
</html>`
}

export function renderClientDashboardPage(username: string, state: CloudState): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(state.panelSettings.panelName)} — Client Area</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>${SHARED_STYLES}</style>
  <script src="https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs/loader.js"></script>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-logo" style="width:36px;height:36px;">${CLOUD_LOGO_SVG}</span>
        <div>
          <div style="font-weight:700;">Client Cloud Panel</div>
          <div class="muted">${escapeHtml(state.panelSettings.panelName)}</div>
        </div>
      </div>

      <nav class="nav" id="client-nav">
        <button class="active" data-tab="overview">Account Overview</button>
        <button data-tab="sites">My Websites & SSL</button>
        <button data-tab="dns">DNS & Email Mailboxes</button>
        <button data-tab="databases">Databases</button>
        <button data-tab="cron">Cron Jobs</button>
        <button data-tab="ftp">FTP Accounts</button>
        <button data-tab="billing">Orders, Invoices & Tickets</button>
      </nav>

      <div style="margin-top:auto; border-top:1px solid var(--border); padding-top:12px;">
        <div class="muted">Client: <strong>${escapeHtml(username)}</strong></div>
        <div class="row" style="margin-top:8px;">
          <button class="sm" onclick="loadClientAll()">Refresh</button>
          <button class="sm danger" id="btn-client-logout">Logout</button>
        </div>
      </div>
    </aside>

    <main class="main">
      <div class="topbar">
        <div>
          <h2 style="margin:0;">cPanel + WHMCS Client Area</h2>
          <div class="muted">Self-service websites, DNS, mailboxes, databases, billing & support</div>
        </div>
        <span class="pill ok" id="client-status-pill">active</span>
      </div>

      <section class="c-tab" id="ctab-overview">
        <div class="grid grid-3" id="client-quota-cards"></div>
      </section>

      <section class="c-tab hidden" id="ctab-sites">
        <div class="card" style="margin-bottom:14px;">
          <h3>Add Website</h3>
          <form id="cform-site" class="form-grid">
            <div class="field"><label>Domain</label><input id="csite-domain" placeholder="myshop.com" required /></div>
            <div class="field"><label>Web Server</label><select id="csite-ws"><option value="nginx">Nginx</option><option value="caddy">Caddy</option><option value="apache">Apache</option></select></div>
            <div class="field"><label>PHP Version</label><input id="csite-php" value="8.3" /></div>
            <div><button type="submit" class="primary">Deploy Site</button></div>
          </form>
        </div>
        <div class="card">
          <h3>My Websites</h3>
          <table><thead><tr><th>Domain</th><th>Stack</th><th>SSL</th><th>Status</th><th>Actions</th></tr></thead><tbody id="csites-tbody"></tbody></table>
        </div>
      </section>

      <section class="c-tab hidden" id="ctab-dns">
        <div class="grid grid-2">
          <div class="card">
            <h3>My DNS Zones</h3>
            <form id="cform-dns" class="form-grid" style="margin-bottom:10px;">
              <div class="field"><label>Domain</label><input id="cdns-domain" placeholder="myshop.com" required /></div>
              <div><button type="submit" class="primary">Add Zone</button></div>
            </form>
            <table><thead><tr><th>Domain</th><th>Records</th><th></th></tr></thead><tbody id="cdns-tbody"></tbody></table>
          </div>
          <div class="card">
            <h3>My Email Mailboxes</h3>
            <form id="cform-mail" class="form-grid" style="margin-bottom:10px;">
              <div class="field"><label>Address</label><input id="cmail-addr" placeholder="hello@myshop.com" required /></div>
              <div class="field"><label>Password</label><input id="cmail-pass" type="password" value="mail12345" required /></div>
              <div><button type="submit" class="primary">Create Mailbox</button></div>
            </form>
            <table><thead><tr><th>Address</th><th>Quota</th><th></th></tr></thead><tbody id="cmail-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <section class="c-tab hidden" id="ctab-databases">
        <div class="grid grid-2">
          <div class="card">
            <h3>My Databases</h3>
            <form id="cform-db" class="form-grid" style="margin-bottom:10px;">
              <div class="field"><label>Engine</label><select id="cdb-engine"><option value="mysql">MySQL</option><option value="postgresql">PostgreSQL</option><option value="redis">Redis</option></select></div>
              <div class="field"><label>DB Name</label><input id="cdb-name" placeholder="shop_db" required /></div>
              <div><button type="submit" class="primary">Create DB</button></div>
            </form>
            <table><thead><tr><th>Name</th><th>Engine</th><th>User</th><th>Port</th><th></th></tr></thead><tbody id="cdb-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <section class="c-tab hidden" id="ctab-cron">
        <div class="card">
          <h3>Cron Jobs</h3>
          <form id="cform-cron" class="form-grid" style="margin-bottom:12px;">
            <div class="field"><label>Name</label><input id="ccron-name" placeholder="Queue Worker" required /></div>
            <div class="field"><label>Schedule</label><input id="ccron-sched" value="*/5 * * * *" required /></div>
            <div class="field"><label>Command</label><input id="ccron-cmd" placeholder="php -v" required /></div>
            <div><button type="submit" class="primary">Add Cron</button></div>
          </form>
          <table><thead><tr><th>Name</th><th>Schedule</th><th>Status</th><th>Last Output</th><th>Actions</th></tr></thead><tbody id="ccron-tbody"></tbody></table>
        </div>
      </section>

      <section class="c-tab hidden" id="ctab-ftp">
        <div class="card">
          <h3>My FTP Accounts</h3>
          <form id="cform-ftp" class="form-grid" style="margin-bottom:10px;">
            <div class="field"><label>Username</label><input id="cftp-user" placeholder="cftp" required /></div>
            <div class="field"><label>Password</label><input id="cftp-pass" type="password" value="ftp12345" required /></div>
            <div><button type="submit" class="primary">Create FTP</button></div>
          </form>
          <table><thead><tr><th>Username</th><th>Home</th><th></th></tr></thead><tbody id="cftp-tbody"></tbody></table>
        </div>
      </section>

      <section class="c-tab hidden" id="ctab-billing">
        <div class="grid grid-2" style="margin-bottom:14px;">
          <div class="card">
            <h3>Order Hosting & Invoices</h3>
            <form id="cform-order" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Plan</label><select id="cord-plan"></select></div>
              <div class="field"><label>Domain</label><input id="cord-domain" placeholder="brandnew.io" required /></div>
              <div><button type="submit" class="primary">Order Now</button></div>
            </form>
            <table><thead><tr><th>Invoice</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody id="cinv-tbody"></tbody></table>
          </div>
          <div class="card">
            <h3>Support Tickets</h3>
            <form id="cform-tkt" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Subject</label><input id="ctkt-sub" placeholder="Need help" required /></div>
              <div class="field"><label>Message</label><input id="ctkt-msg" placeholder="Describe your issue" required /></div>
              <div><button type="submit" class="primary">Submit Ticket</button></div>
            </form>
            <table><thead><tr><th>Subject</th><th>Status</th><th>Messages</th></tr></thead><tbody id="ctkt-tbody"></tbody></table>
          </div>
        </div>
      </section>
    </main>
  </div>
  <div class="modal-backdrop" id="cmodal-backdrop">
    <div class="modal">
      <div class="row" style="justify-content:space-between;margin-bottom:10px;">
        <h3 id="cmodal-title" style="margin:0;">Modal</h3>
        <button class="sm" onclick="ccloseModal()">Close</button>
      </div>
      <div id="cmodal-body"></div>
    </div>
  </div>
  <div class="toast" id="ctoast"></div>

  <script>
    let CSTATE = null;
    function esc(v) { return String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'); }
    function ctoast(msg) { const el = document.getElementById('ctoast'); el.textContent = msg; el.style.display = 'block'; clearTimeout(window.__ct); window.__ct = setTimeout(() => { el.style.display = 'none'; }, 3500); }
    function copenModal(title, htmlContent) { document.getElementById('cmodal-title').textContent = title; document.getElementById('cmodal-body').innerHTML = htmlContent; document.getElementById('cmodal-backdrop').style.display = 'grid'; }
    function ccloseModal() { document.getElementById('cmodal-backdrop').style.display = 'none'; }
    async function capi(url, opts = {}) { const res = await fetch(url, { headers: { 'content-type': 'application/json', ...(opts.headers || {}) }, ...opts }); const data = await res.json(); if (!res.ok) throw new Error(data.message || 'Error'); return data; }

    document.querySelectorAll('#client-nav button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#client-nav button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.c-tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'ctab-' + btn.dataset.tab));
      });
    });
    document.getElementById('btn-client-logout').addEventListener('click', async () => { await capi('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; });

    async function loadClientAll() {
      CSTATE = await capi('/api/state');
      const ten = CSTATE.tenants[0] || {};
      const plan = CSTATE.plans.find((p) => p.id === ten.planId) || { name: 'Standard', maxSites: 5, maxDatabases: 5, maxFtp: 5 };
      const stPill = document.getElementById('client-status-pill');
      stPill.textContent = ten.status || 'active';
      stPill.className = 'pill ' + (ten.status === 'active' ? 'ok' : 'danger');

      document.getElementById('client-quota-cards').innerHTML =
        '<div class="card"><div class="muted">Active Plan</div><div class="metric-val">' + esc(plan.name) + '</div><div class="muted">' + esc(ten.email || '') + '</div></div>' +
        '<div class="card"><div class="muted">Websites Used</div><div class="metric-val">' + CSTATE.sites.length + ' / ' + esc(plan.maxSites) + '</div></div>' +
        '<div class="card"><div class="muted">Databases / Mailboxes</div><div class="metric-val">' + CSTATE.databases.length + ' DB · ' + (CSTATE.emailAccounts || []).length + ' Mail</div></div>';

      document.getElementById('cord-plan').innerHTML = CSTATE.plans.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + ' ($' + esc(p.priceMonthly) + '/mo)</option>').join('');
      document.getElementById('csites-tbody').innerHTML = CSTATE.sites.map((s) =>
        '<tr><td><strong>' + esc(s.domain) + '</strong></td><td>' + esc(s.webServer) + '</td><td>' + (s.sslEnabled ? '<span class="pill ok">SSL</span>' : '<span class="pill warn">No SSL</span>') + '</td><td>' + esc(s.status) + '</td><td><button class="sm" onclick="cOpenSiteFiles(\\'' + esc(s.id) + '\\')">Files</button> <button class="sm" onclick="cDeployWordpress(\\'' + esc(s.id) + '\\')">Deploy WP</button> <button class="sm" onclick="cIssueSsl(\\'' + esc(s.id) + '\\')">SSL</button> <button class="sm danger" onclick="cDelSite(\\'' + esc(s.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cdns-tbody').innerHTML = (CSTATE.dnsZones || []).map((z) =>
        '<tr><td>' + esc(z.domain) + '</td><td>' + esc(z.records.length) + '</td><td><button class="sm danger" onclick="cDelDns(\\'' + esc(z.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cmail-tbody').innerHTML = (CSTATE.emailAccounts || []).map((m) =>
        '<tr><td>' + esc(m.address) + '</td><td>' + esc(m.quotaMb) + ' MB</td><td><button class="sm danger" onclick="cDelMail(\\'' + esc(m.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cdb-tbody').innerHTML = CSTATE.databases.map((d) =>
        '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.engine) + '</td><td>' + esc(d.username || '-') + '</td><td>' + esc(d.port) + '</td><td class="row"><button class="sm" onclick="cDbConn(\\'' + esc(d.id) + '\\')">Conn</button> <button class="sm" onclick="cDbQuery(\\'' + esc(d.id) + '\\')">Query</button> <button class="sm" onclick="cDbRotate(\\'' + esc(d.id) + '\\')">Rotate</button> <button class="sm" onclick="cDbImport(\\'' + esc(d.id) + '\\')">Import</button> <button class="sm" onclick="cDbExport(\\'' + esc(d.id) + '\\')">Export</button> <button class="sm" onclick="cDbPma(\\'' + esc(d.id) + '\\')">phpMyAdmin</button> <button class="sm danger" onclick="cDelDb(\\'' + esc(d.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('ccron-tbody').innerHTML = (CSTATE.cronJobs || []).map((c) =>
        '<tr><td><strong>' + esc(c.name) + '</strong><div class="muted"><code>' + esc(c.command) + '</code></div></td><td><code>' + esc(c.schedule) + '</code></td><td>' + (c.enabled ? '<span class="pill ok">enabled</span>' : '<span class="pill warn">disabled</span>') + '</td><td>' + esc(c.lastOutput || 'Never run') + '</td><td class="row"><button class="sm success" onclick="cRunCron(\\'' + esc(c.id) + '\\')">Run</button><button class="sm" onclick="cEditCron(\\'' + esc(c.id) + '\\')">Edit</button><button class="sm" onclick="cToggleCron(\\'' + esc(c.id) + '\\', ' + (c.enabled ? 'false' : 'true') + ')">' + (c.enabled ? 'Disable' : 'Enable') + '</button><button class="sm danger" onclick="cDelCron(\\'' + esc(c.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cftp-tbody').innerHTML = CSTATE.ftpAccounts.map((f) =>
        '<tr><td>' + esc(f.username) + '</td><td>' + esc(f.homeDir) + '</td><td><button class="sm danger" onclick="cDelFtp(\\'' + esc(f.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cinv-tbody').innerHTML = CSTATE.invoices.map((i) =>
        '<tr><td><strong>' + esc(i.number) + '</strong><div class="muted">' + esc(i.description) + '</div></td><td>$' + esc(i.total) + '</td><td><span class="pill ' + (i.status === 'paid' ? 'ok' : 'warn') + '">' + esc(i.status) + '</span></td><td><a href="/api/billing/invoices/' + esc(i.id) + '/receipt" target="_blank">Receipt</a> ' + (i.status !== 'paid' ? '<button class="sm success" onclick="cPay(\\'' + esc(i.id) + '\\')">Pay Now</button>' : '') + '</td></tr>'
      ).join('');
      document.getElementById('ctkt-tbody').innerHTML = CSTATE.tickets.map((t) =>
        '<tr><td>' + esc(t.subject) + '</td><td>' + esc(t.status) + '</td><td>' + esc(t.messages.length) + '</td></tr>'
      ).join('');
    }

    document.getElementById('cform-site').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await capi('/api/hosting/sites', { method: 'POST', body: JSON.stringify({ domain: document.getElementById('csite-domain').value, webServer: document.getElementById('csite-ws').value, phpVersion: document.getElementById('csite-php').value, sslEnabled: true, forceHttps: true }) });
        ctoast('Website created');
        await loadClientAll();
      } catch (err) { ctoast(err.message); }
    });
    async function cIssueSsl(id) { await capi('/api/hosting/sites/' + encodeURIComponent(id) + '/ssl', { method: 'POST', body: JSON.stringify({}) }); await loadClientAll(); }
    async function cDeployWordpress(id) { await capi('/api/hosting/sites/' + encodeURIComponent(id) + '/deploy-app', { method: 'POST', body: JSON.stringify({ template: 'wordpress' }) }); ctoast('WordPress starter deployed'); await loadClientAll(); }
    async function cDelSite(id) { await capi('/api/hosting/sites/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }
    function cOpenSiteFiles(id) {
      const site = (CSTATE.sites || []).find((s) => s.id === id);
      if (!site) return;
      const btn = document.querySelector('#client-nav button[data-tab="files"]');
      if (btn) btn.click();
      const path = site.docRoot || '';
      const input = document.getElementById('fm-path');
      if (input) input.value = path;
      loadFiles(path);
    }

    document.getElementById('cform-dns').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await capi('/api/dns/zones', { method: 'POST', body: JSON.stringify({ domain: document.getElementById('cdns-domain').value }) }); await loadClientAll(); } catch (err) { ctoast(err.message); }
    });
    async function cDelDns(id) { await capi('/api/dns/zones/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }
    document.getElementById('cform-mail').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await capi('/api/email/accounts', { method: 'POST', body: JSON.stringify({ address: document.getElementById('cmail-addr').value, password: document.getElementById('cmail-pass').value }) }); await loadClientAll(); } catch (err) { ctoast(err.message); }
    });
    async function cDelMail(id) { await capi('/api/email/accounts/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }

    document.getElementById('cform-db').addEventListener('submit', async (e) => { e.preventDefault(); try { await capi('/api/hosting/databases', { method: 'POST', body: JSON.stringify({ engine: document.getElementById('cdb-engine').value, name: document.getElementById('cdb-name').value }) }); await loadClientAll(); } catch (err) { ctoast(err.message); } });
    async function cDelDb(id) { await capi('/api/hosting/databases/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }
    async function cDbRotate(id) { if (!confirm('Rotate this database password?')) return; try { const r = await capi('/api/hosting/databases/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ rotatePassword: true }) }); ctoast('New password: ' + (r.generatedPassword || '(rotated)')); await loadClientAll(); } catch (e) { ctoast(e.message); } }
    async function cDbImport(id) { const sql = prompt('Paste SQL to import:'); if (!sql) return; try { const b64 = btoa(unescape(encodeURIComponent(sql))); await capi('/api/hosting/databases/' + encodeURIComponent(id) + '/import', { method: 'POST', body: JSON.stringify({ sqlBase64: b64 }) }); ctoast('SQL imported'); } catch (e) { ctoast(e.message); } }
    async function cDbExport(id) { try { const r = await capi('/api/hosting/databases/' + encodeURIComponent(id) + '/export'); if (r.sqlBase64) { const blob = new Blob([decodeURIComponent(escape(atob(r.sqlBase64)))], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.filename || 'db.sql'; a.click(); } else { ctoast('Export unavailable'); } } catch (e) { ctoast(e.message); } }
    async function cDbPma(id) { try { const r = await capi('/api/hosting/databases/' + encodeURIComponent(id) + '/phpmyadmin'); window.open(r.url, '_blank'); } catch (e) { ctoast(e.message); } }
    function cDbConn(id) { const db = (CSTATE.databases || []).find((d) => d.id === id); if (!db) return; copenModal('Database Connection', '<pre>' + esc(JSON.stringify({ host: db.host, port: db.port, database: db.name, username: db.username, engine: db.engine }, null, 2)) + '</pre>'); }
    async function cDbQuery(id) { const sql = prompt('SQL to execute:'); if (!sql) return; try { const r = await capi('/api/hosting/databases/' + encodeURIComponent(id) + '/query', { method: 'POST', body: JSON.stringify({ sql: sql }) }); copenModal('Query Result', '<pre>' + esc(r.output || r.stderr || 'OK') + '</pre>'); } catch (e) { ctoast(e.message); } }
    document.getElementById('cform-ftp').addEventListener('submit', async (e) => { e.preventDefault(); try { await capi('/api/hosting/ftp', { method: 'POST', body: JSON.stringify({ username: document.getElementById('cftp-user').value, password: document.getElementById('cftp-pass').value }) }); await loadClientAll(); } catch (err) { ctoast(err.message); } });
    async function cDelFtp(id) { await capi('/api/hosting/ftp/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }
    document.getElementById('cform-cron').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await capi('/api/hosting/cron', { method: 'POST', body: JSON.stringify({ name: document.getElementById('ccron-name').value, schedule: document.getElementById('ccron-sched').value, command: document.getElementById('ccron-cmd').value }) });
        ctoast('Cron created');
        await loadClientAll();
      } catch (err) { ctoast(err.message); }
    });
    async function cRunCron(id) { try { const r = await capi('/api/hosting/cron/' + encodeURIComponent(id) + '/run', { method: 'POST' }); ctoast('Cron finished: ' + r.lastStatus); await loadClientAll(); } catch (e) { ctoast(e.message); } }
    async function cEditCron(id) {
      const job = (CSTATE.cronJobs || []).find((c) => c.id === id);
      if (!job) return;
      const name = prompt('Cron name:', job.name);
      if (name === null) return;
      const schedule = prompt('Schedule:', job.schedule);
      if (schedule === null) return;
      const command = prompt('Command:', job.command);
      if (command === null) return;
      try { await capi('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ name: name.trim(), schedule: schedule.trim(), command: command.trim() }) }); ctoast('Cron updated', 'ok'); await loadClientAll(); }
      catch (e) { ctoast(e.message); }
    }
    async function cToggleCron(id, enabled) {
      try { await capi('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ enabled: Boolean(enabled) }) }); ctoast(enabled ? 'Cron enabled' : 'Cron disabled'); await loadClientAll(); }
      catch (e) { ctoast(e.message); }
    }
    async function cDelCron(id) { await capi('/api/hosting/cron/' + encodeURIComponent(id), { method: 'DELETE' }); await loadClientAll(); }
    document.getElementById('cform-order').addEventListener('submit', async (e) => { e.preventDefault(); try { await capi('/api/billing/orders', { method: 'POST', body: JSON.stringify({ planId: document.getElementById('cord-plan').value, domain: document.getElementById('cord-domain').value }) }); ctoast('Order created'); await loadClientAll(); } catch (err) { ctoast(err.message); } });
    async function cPay(id) { const r = await capi('/api/billing/invoices/' + encodeURIComponent(id) + '/pay', { method: 'POST', body: JSON.stringify({ paymentMethod: 'client-portal' }) }); ctoast(r.provisionedSite ? ('Provisioned ' + r.provisionedSite.domain) : 'Invoice paid'); await loadClientAll(); }
    document.getElementById('cform-tkt').addEventListener('submit', async (e) => { e.preventDefault(); await capi('/api/billing/tickets', { method: 'POST', body: JSON.stringify({ subject: document.getElementById('ctkt-sub').value, message: document.getElementById('ctkt-msg').value }) }); await loadClientAll(); });

    loadClientAll().catch((e) => ctoast(e.message));
  </script>
</body>
</html>`
}
