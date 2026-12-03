import type { CloudState } from '../types'
import { CLOUD_FAVICON, CLOUD_LOGO_SVG } from './logo'
import { CLIENT_COMMON_JS, escapeHtml, SHARED_STYLES } from './shared'

export function renderAdminDashboardPage(username: string, state: CloudState): string {
  const isBusiness = state.panelSettings.panelMode !== 'individual'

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
        <span class="brand-logo">${CLOUD_LOGO_SVG}</span>
        <div style="min-width:0;">
          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="sb-panel-name">${escapeHtml(state.panelSettings.panelName)}</div>
          <span class="brand-cloud-tag">PhoeniXServ Cloud</span>
          <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">v${escapeHtml(state.panelSettings.panelVersion)} · <span id="sb-node-name">${escapeHtml(state.panelSettings.hostname)}</span></div>
        </div>
      </div>

      <div class="nav-group">
        <div class="nav-label">Server &amp; Infrastructure</div>
        <nav class="nav" id="admin-nav">
          <button class="active" data-tab="overview"><span class="nav-left"><span>Overview &amp; Monitor</span></span><span class="pill ok" id="nav-lic-badge">...</span></button>
          <button data-tab="sites"><span class="nav-left"><span>Websites, App &amp; SSL</span></span><span class="pill info" id="nav-sites-count">0</span></button>
          <button data-tab="dns"><span class="nav-left"><span>DNS Zones</span></span><span class="pill" id="nav-dns-count">0</span></button>
          <button data-tab="mail"><span class="nav-left"><span>Email Mailboxes</span></span><span class="pill" id="nav-mail-count">0</span></button>
          <button data-tab="services"><span class="nav-left"><span>Runtimes, Logs &amp; Config</span></span><span class="pill info" id="nav-svc-count">0</span></button>
          <button data-tab="databases"><span class="nav-left"><span>Databases</span></span><span class="pill" id="nav-db-count">0</span></button>
          <button data-tab="ftp"><span class="nav-left"><span>FTP Accounts</span></span><span class="pill" id="nav-ftp-count">0</span></button>
          <button data-tab="files"><span class="nav-left"><span>File Manager</span></span></button>
          <button data-tab="cron"><span class="nav-left"><span>Cron Jobs</span></span></button>
          <button data-tab="docker"><span class="nav-left"><span>Docker &amp; Web Console</span></span></button>
          <button data-tab="security"><span class="nav-left"><span>Firewall &amp; Real Backups</span></span></button>

          ${isBusiness ? `
          <div class="nav-label" style="margin-top:8px;">Business &amp; WHMCS</div>
          <button data-tab="billing"><span class="nav-left"><span>WHMCS Billing & Clients</span></span><span class="pill warn" id="nav-inv-count">0</span></button>
          <button data-tab="resellers"><span class="nav-left"><span>Reseller Partners</span></span><span class="pill pro" id="nav-res-count">0</span></button>
          ` : ''}

          <div class="nav-label" style="margin-top:8px;">Ecosystem &amp; Node</div>
          <button data-tab="plugins"><span class="nav-left"><span>Plugin Store (aaPanel)</span></span><span class="pill pro" id="nav-plg-count">0</span></button>
          <button data-tab="portal"><span class="nav-left"><span>Portal, Settings &amp; Audit</span></span></button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div class="row between">
          <span class="pill ${isBusiness ? 'pro' : 'info'}" id="sb-mode-pill">${isBusiness ? 'Business Edition' : 'Individual Server'}</span>
          <a href="/status" target="_blank" class="muted">Status &amp; KB</a>
        </div>
        ${isBusiness ? `
        <div class="row">
          <a href="/client" target="_blank" style="flex:1;"><button type="button" class="xs secondary" style="width:100%;">Client Area</button></a>
          <a href="/reseller" target="_blank" style="flex:1;"><button type="button" class="xs secondary" style="width:100%;">Reseller Panel</button></a>
        </div>` : ''}
        <div class="muted">Signed in as <strong>${escapeHtml(username)}</strong> (Root)</div>
        <div class="row">
          <button class="sm" id="btn-refresh-all" style="flex:1;">Refresh</button>
          <button class="sm danger" id="btn-logout">Logout</button>
        </div>
      </div>
    </aside>

    <main class="main">
      <div class="topbar">
        <div class="row">
          <button type="button" class="sm mobile-menu-btn" onclick="toggleSidebarMobile()">Menu</button>
          <div>
            <h2 class="topbar-title" id="topbar-section-title">PhoeniXServ Cloud Control Plane</h2>
            <div class="muted" id="topbar-section-sub">${isBusiness ? 'Monolith Cloud Hosting + WHMCS Billing + Reseller + Live Host Ops' : 'Dedicated Individual Server Panel · Focused Self-Hosted Management'}</div>
          </div>
        </div>
        <div class="row">
          <span class="pill info" id="hdr-exec-mode">mode: ${escapeHtml(state.panelSettings.execMode)}</span>
          <span class="pill" id="hdr-portal-status">Portal: idle</span>
          <button class="sm primary" id="btn-quick-sync">Auto-Sync &amp; Detect Updates</button>
          <button class="sm" id="btn-quick-hb">Heartbeat</button>
        </div>
      </div>

      <div id="update-banner" class="alert-banner warn hidden"></div>

      <!-- TAB: OVERVIEW -->
      <section class="tab-panel" id="tab-overview">
        <div class="grid grid-4" id="telemetry-cards"></div>
        <div class="grid grid-2" style="margin-top:14px;">
          <div class="card chart-card">
            <div class="card-header">
              <div>
                <h3>Live Performance Telemetry</h3>
                <div class="muted">CPU load &amp; memory pressure sampled from this host</div>
              </div>
              <div class="row"><span class="live-dot"></span><span class="muted" id="chart-updated">connecting…</span></div>
            </div>
            <div class="row" style="gap:16px;margin-bottom:8px;">
              <span class="legend-item"><span class="legend-swatch cpu"></span>CPU load</span>
              <span class="legend-item"><span class="legend-swatch mem"></span>Memory</span>
            </div>
            <div id="perf-chart" class="chart-board" style="height:172px;"></div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3>Capacity Gauges</h3>
              <span class="pill info" id="gauge-node">node</span>
            </div>
            <div class="gauge-row">
              <div class="gauge">
                <svg viewBox="0 0 120 120" class="gauge-svg">
                  <circle class="gauge-track" cx="60" cy="60" r="48"></circle>
                  <circle class="gauge-ring" id="gauge-mem-ring" cx="60" cy="60" r="48" stroke="#38bdf8" stroke-dasharray="301.6" stroke-dashoffset="301.6"></circle>
                </svg>
                <div class="gauge-center"><div class="gauge-val" id="gauge-mem-val">--</div><div class="gauge-label">MEMORY</div></div>
                <div class="muted" id="gauge-mem-sub">waiting…</div>
              </div>
              <div class="gauge">
                <svg viewBox="0 0 120 120" class="gauge-svg">
                  <circle class="gauge-track" cx="60" cy="60" r="48"></circle>
                  <circle class="gauge-ring" id="gauge-disk-ring" cx="60" cy="60" r="48" stroke="#a78bfa" stroke-dasharray="301.6" stroke-dashoffset="301.6"></circle>
                </svg>
                <div class="gauge-center"><div class="gauge-val" id="gauge-disk-val">--</div><div class="gauge-label">DISK</div></div>
                <div class="muted" id="gauge-disk-sub">waiting…</div>
              </div>
            </div>
            <div class="muted" id="gauge-foot" style="margin-top:10px;">Awaiting first sample…</div>
          </div>
        </div>
        <div class="grid grid-2" style="margin-top:14px;">
          <div class="card">
            <div class="card-header">
              <h3>License &amp; Portal Entitlement</h3>
              <a href="/setup" class="muted">Edition Setup &rarr;</a>
            </div>
            <div id="overview-license-box"></div>
            <div class="row" style="margin-top:12px;">
              <button class="sm primary" onclick="verifyLicense()">Verify License</button>
              <button class="sm" onclick="probeHostBinaries()">Probe Host Binaries</button>
              <button class="sm" onclick="checkPanelUpdate()">Check Update</button>
              ${isBusiness ? '<button class="sm warn" onclick="runLifecycle()">Overdue Lifecycle</button>' : ''}
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3>Live Host Ports &amp; Process Monitor</h3>
              <button class="sm" onclick="loadSystemInspect()">Refresh Live OS Stats</button>
            </div>
            <div id="overview-ports-box" class="muted" style="margin-bottom:8px;">Loading host ports...</div>
            <div class="table-wrap" style="max-height:190px;overflow:auto;">
              <table><thead><tr><th>PID</th><th>Command</th><th>CPU%</th><th>RAM%</th><th></th></tr></thead><tbody id="proc-tbody"></tbody></table>
            </div>
          </div>
        </div>
        <div class="card" style="margin-top:14px;">
          <div class="card-header">
            <h3>Recent Audit Activity</h3>
            <button class="sm secondary" onclick="switchTab('portal')">View Full Audit</button>
          </div>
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
            <div class="field ${isBusiness ? '' : 'hidden'}"><label>Tenant / Owner</label><select id="site-tenant"></select></div>
            <div class="field"><label>Web Server</label><select id="site-webserver"><option value="nginx">Nginx</option><option value="caddy">Caddy</option><option value="apache">Apache</option></select></div>
            <div class="field"><label>Runtime</label><select id="site-runtime"><option value="php">PHP</option><option value="node">Node.js</option><option value="python">Python</option><option value="static">Static</option><option value="proxy">Reverse Proxy</option></select></div>
            <div class="field"><label>PHP Version</label><input id="site-php" value="8.3" /></div>
            <div class="field"><label>Proxy Target</label><input id="site-proxy" placeholder="http://127.0.0.1:3000" /></div>
            <div class="field"><label>Auto SSL</label><select id="site-ssl"><option value="1">SSL Enabled</option><option value="0">HTTP Only</option></select></div>
            <div><button type="submit" class="primary" style="width:100%;">Create Website</button></div>
          </form>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>Hosted Websites</h3>
            <input id="site-search" placeholder="Search domain..." style="width:220px;" oninput="renderSitesTable()" />
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Domain &amp; DocRoot</th>${isBusiness ? '<th>Tenant</th>' : ''}<th>Stack</th><th>SSL</th><th>Status</th><th>Actions</th></tr></thead>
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
              <div class="field ${isBusiness ? '' : 'hidden'}"><label>Tenant</label><select id="dns-tenant"></select></div>
              <div><button type="submit" class="primary" style="width:100%;">Create Zone</button></div>
            </form>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Domain</th><th>Records</th><th>Actions</th></tr></thead>
                <tbody id="dns-tbody"></tbody>
              </table>
            </div>
          </div>

        </div>
      </section>

      <!-- TAB: MAIL -->
      <section class="tab-panel hidden" id="tab-mail">
        <div class="card">
          <h3>Email / SMTP Accounts</h3>
          <form id="form-add-mail" class="form-grid" style="margin-bottom:12px;">
            <div class="field"><label>Email Address</label><input id="mail-addr" placeholder="info@example.com" required /></div>
            <div class="field"><label>Password</label><input id="mail-pass" type="password" value="mail12345" required /></div>
            <div class="field"><label>Quota MB</label><input id="mail-quota" type="number" value="1024" /></div>
            <div class="field ${isBusiness ? '' : 'hidden'}"><label>Tenant</label><select id="mail-tenant"></select></div>
            <div><button type="submit" class="primary" style="width:100%;">Create Mailbox</button></div>
          </form>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Address</th><th>Domain</th><th>Quota</th><th>Status</th><th></th></tr></thead>
              <tbody id="mail-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: SERVICES & RUNTIMES -->
      <section class="tab-panel hidden" id="tab-services">
        <div class="card">
          <div class="card-header">
            <div>
              <h3>PhoeniXServ Runtimes &amp; Services</h3>
              <div class="muted">Auto-detects &amp; auto-adds latest software versions from Portal &amp; upstream feeds (older versions preserved)</div>
            </div>
            <div class="row">
              <button class="sm" onclick="probeHostBinaries()">Probe Host</button>
              <button class="sm" onclick="detectServiceUpdates(false)">Detect Updates</button>
              <button class="sm primary" onclick="detectServiceUpdates(true)">Auto-Add Latest</button>
              <button class="sm success" onclick="upgradeAllServices()">Upgrade All</button>
            </div>
          </div>
          <div class="subtabs" id="svc-cat-tabs">
            <button class="active" onclick="setSvcCat('all', this)">All</button>
            <button onclick="setSvcCat('webserver', this)">Web Servers</button>
            <button onclick="setSvcCat('runtime', this)">Runtimes</button>
            <button onclick="setSvcCat('database', this)">Databases</button>
            <button onclick="setSvcCat('cache', this)">Cache</button>
            <button onclick="setSvcCat('tool', this)">Tools</button>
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
            <h3>Databases</h3>
            <form id="form-add-db" class="form-grid" style="margin-bottom:14px;">
              <div class="field"><label>Engine</label><select id="db-engine"><option value="mysql">MySQL</option><option value="mariadb">MariaDB</option><option value="postgresql">PostgreSQL</option><option value="redis">Redis</option><option value="mongodb">MongoDB</option></select></div>
              <div class="field"><label>DB Name</label><input id="db-name" placeholder="app_prod" required /></div>
              <div class="field"><label>Username</label><input id="db-user" placeholder="app_usr" /></div>
              <div class="field ${isBusiness ? '' : 'hidden'}"><label>Tenant</label><select id="db-tenant"></select></div>
              <div><button type="submit" class="primary" style="width:100%;">Create DB</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Name</th><th>Engine</th><th>User</th><th>Port</th><th>Actions</th></tr></thead><tbody id="db-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      <!-- TAB: FTP -->
      <section class="tab-panel hidden" id="tab-ftp">
        <div class="card">
          <h3>FTP Accounts</h3>
          <form id="form-add-ftp" class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Username</label><input id="ftp-user" placeholder="deploy_ftp" required /></div>
            <div class="field"><label>Password</label><input id="ftp-pass" type="password" value="ftp12345" required /></div>
            <div class="field"><label>Quota (MB)</label><input id="ftp-quota" type="number" value="2048" /></div>
            <div class="field ${isBusiness ? '' : 'hidden'}"><label>Tenant</label><select id="ftp-tenant"></select></div>
            <div><button type="submit" class="primary" style="width:100%;">Create FTP</button></div>
          </form>
          <div class="table-wrap"><table><thead><tr><th>Username</th><th>Home</th><th>Quota</th><th>Status</th><th></th></tr></thead><tbody id="ftp-tbody"></tbody></table></div>
        </div>
      </section>

      <!-- TAB: FILE MANAGER -->
      <section class="tab-panel hidden" id="tab-files">
        <div class="card">
          <div class="card-header">
            <h3>File Manager (cPanel-style)</h3>
            <span class="muted" id="fm-crumb">/</span>
          </div>
          <div class="row" style="margin-bottom:10px; gap:6px; flex-wrap:wrap;">
            <button class="sm" onclick="fmUp()">Up</button>
            <button class="sm" onclick="fmReload()">Reload</button>
            <button class="sm" onclick="fmToggleHidden()">Hidden</button>
            <input id="fm-search" placeholder="Search files" style="flex:1; min-width:140px;" oninput="fmSearch()" />
            <input id="fm-path" placeholder="Relative path (empty = root)" style="flex:2; min-width:180px;" />
            <button class="sm primary" onclick="loadFiles()">Open</button>
          </div>
          <div class="row" style="margin-bottom:10px; gap:6px; flex-wrap:wrap;">
            <input id="fm-new-name" placeholder="folder or filename.txt" style="flex:1;" />
            <button class="sm" onclick="fmMkdir()">+ Folder</button>
            <button class="sm success" onclick="fmNewFile()">+ File</button>
            <label class="sm" style="cursor:pointer; padding:6px 10px; border:1px solid var(--line); border-radius:6px;">Upload <input type="file" id="fm-upload" multiple hidden onchange="fmUpload(this)" /></label>
            <button class="sm" onclick="fmZip()">Zip</button>
          </div>
          <div id="fm-breadcrumbs" class="row" style="margin-bottom:8px; gap:4px; flex-wrap:wrap;"></div>
          <div class="table-wrap" style="max-height:320px;overflow:auto;">
            <table><thead><tr><th>Name</th><th>Kind</th><th>Size</th><th>Modified</th><th>Mode</th><th>Actions</th></tr></thead><tbody id="fm-tbody"></tbody></table>
          </div>
          <div id="fm-editor-box" class="hidden" style="margin-top:12px;">
            <div class="row between" style="margin-bottom:6px;">
              <strong id="fm-editing-path"></strong>
              <div class="row">
                <button class="sm primary" onclick="fmSaveFile()">Save File</button>
                <button class="sm secondary" onclick="document.getElementById('fm-editor-box').classList.add('hidden')">Close</button>
              </div>
            </div>
            <div id="monaco-editor" class="hidden" style="height:420px; border:1px solid var(--border); border-radius:8px;"></div>
            <textarea id="fm-editor" rows="12" class="mono"></textarea>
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
            <div><button type="submit" class="primary" style="width:100%;">Add Cron</button></div>
          </form>
          <div class="table-wrap">
            <table><thead><tr><th>Name</th><th>Schedule</th><th>Status</th><th>Last Output</th><th>Actions</th></tr></thead><tbody id="cron-tbody"></tbody></table>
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
              <div><button type="submit" class="primary" style="width:100%;">Deploy</button></div>
            </form>
            <div id="docker-daemon-info" class="muted" style="margin-bottom:8px;"></div>
            <div class="table-wrap">
              <table><thead><tr><th>Name</th><th>Image</th><th>Ports</th><th>Status</th><th>Actions</th></tr></thead><tbody id="cnt-tbody"></tbody></table>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3>Admin Console / Shell Terminal</h3>
              <div class="row">
                <button type="button" class="xs" onclick="quickTerm('uname -a')">uname</button>
                <button type="button" class="xs" onclick="quickTerm('df -h')">df -h</button>
                <button type="button" class="xs" onclick="quickTerm('free -m')">free -m</button>
                <button type="button" class="xs" onclick="quickTerm('ls -la')">ls -la</button>
              </div>
            </div>
            <div class="term-shell">
              <div class="term-head">
                <span class="live-dot"></span>
                <span class="term-cwd" id="term-cwd">~</span>
                <span class="pill ${state.panelSettings.execMode === 'systemd' ? 'ok' : 'warn'}" id="term-mode-pill">${escapeHtml(state.panelSettings.execMode)}</span>
                <span style="flex:1;"></span>
                <button type="button" class="xs" onclick="termClear()">Clear</button>
              </div>
              <div id="term-out" class="term-body">PhoeniXServ Cloud console ready. Commands run in the panel workspace root.</div>
              <form id="form-terminal" class="term-input-row">
                <span class="term-prompt">$</span>
                <input id="term-cmd" autocomplete="off" spellcheck="false" placeholder="type a command, e.g. ls -la" />
                <button type="submit" class="primary sm">Run</button>
              </form>
              <div class="muted" style="padding:0 12px 9px;">↑ / ↓ history · Tab path completion · Ctrl+L clear · cd to change directory</div>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB: SECURITY & BACKUPS -->
      <section class="tab-panel hidden" id="tab-security">
        <div class="grid grid-2">
          <div class="card">
            <h3>Firewall &amp; WAF Rules</h3>
            <form id="form-add-fw" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Port</label><input id="fw-port" placeholder="8080" required /></div>
              <div class="field"><label>Protocol</label><select id="fw-proto"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="both">Both</option></select></div>
              <div class="field"><label>Action</label><select id="fw-action"><option value="allow">Allow</option><option value="deny">Deny</option></select></div>
              <div class="field"><label>Source / IP</label><input id="fw-src" value="0.0.0.0/0" /></div>
              <div><button type="submit" class="primary" style="width:100%;">Add Rule</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Port</th><th>Proto</th><th>Action</th><th>Source</th><th></th></tr></thead><tbody id="fw-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3>Verified Cloud Snapshots &amp; Restore</h3>
              <button class="sm" onclick="exportState()">Export JSON State</button>
            </div>
            <form id="form-add-bkp" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Scope</label><select id="bkp-scope"><option value="full">Full Server</option><option value="site">Websites &amp; DNS</option><option value="database">Databases</option></select></div>
              <div class="field"><label>Label</label><input id="bkp-label" placeholder="Pre-deploy snapshot" /></div>
              <div><button type="submit" class="primary" style="width:100%;">Create Snapshot</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Label</th><th>Scope</th><th>Size</th><th>Actions</th></tr></thead><tbody id="bkp-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      ${isBusiness ? `
      <!-- TAB: WHMCS BILLING -->
      <section class="tab-panel hidden" id="tab-billing">
        <div class="subtabs" id="billing-subtabs">
          <button class="active" onclick="switchBillingSub('plans', this)">Plans &amp; Promos</button>
          <button onclick="switchBillingSub('clients', this)">Clients / Tenants</button>
          <button onclick="switchBillingSub('orders', this)">Orders &amp; Invoices</button>
          <button onclick="switchBillingSub('tickets', this)">Support Tickets</button>
          <button onclick="switchBillingSub('kb', this)">KB &amp; Announcements</button>
        </div>

        <div id="bsub-plans" class="grid grid-2">
          <div class="card">
            <h3>Hosting Plans</h3>
            <form id="form-add-plan" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Name</label><input id="plan-name" placeholder="Enterprise Cloud" required /></div>
              <div class="field"><label>Price ($)</label><input id="plan-price" type="number" value="49" /></div>
              <div class="field"><label>Max Sites</label><input id="plan-sites" type="number" value="25" /></div>
              <div class="field"><label>Max DBs</label><input id="plan-dbs" type="number" value="30" /></div>
              <div><button type="submit" class="primary" style="width:100%;">Add Plan</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Plan</th><th>Price</th><th>Quotas</th><th></th></tr></thead><tbody id="plans-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <h3>Promo Codes &amp; Discounts</h3>
            <form id="form-add-promo" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Promo Code</label><input id="prm-code" placeholder="HEMAT30" required /></div>
              <div class="field"><label>Discount (%)</label><input id="prm-pct" type="number" value="20" min="1" max="100" /></div>
              <div class="field"><label>Max Uses</label><input id="prm-max" type="number" value="100" /></div>
              <div><button type="submit" class="primary" style="width:100%;">Create Promo</button></div>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Code</th><th>Discount</th><th>Usage</th><th></th></tr></thead><tbody id="promos-tbody"></tbody></table></div>
          </div>
        </div>

        <div id="bsub-clients" class="card hidden">
          <div class="card-header">
            <h3>Clients / Tenants</h3>
            <button class="sm" onclick="recalcDiskUsage()">Recalculate Disk Usage</button>
          </div>
          <form id="form-add-tenant" class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Full Name</label><input id="ten-name" placeholder="Acme Studios" required /></div>
            <div class="field"><label>Email</label><input id="ten-email" placeholder="ops@acme.io" required /></div>
            <div class="field"><label>Username</label><input id="ten-user" placeholder="acme" required /></div>
            <div class="field"><label>Password</label><input id="ten-pass" type="password" value="client123" /></div>
            <div class="field"><label>Plan</label><select id="ten-plan"></select></div>
            <div><button type="submit" class="primary" style="width:100%;">Create Tenant</button></div>
          </form>
          <div class="table-wrap"><table><thead><tr><th>Client</th><th>Plan / Disk</th><th>Wallet</th><th>Status</th><th>Actions</th></tr></thead><tbody id="tenants-tbody"></tbody></table></div>
        </div>

        <div id="bsub-orders" class="card hidden">
          <div class="card-header">
            <h3>Orders &amp; Invoices</h3>
            <button class="sm warn" onclick="runLifecycle()">Run Overdue Check</button>
          </div>
          <form id="form-add-order" class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Tenant</label><select id="ord-tenant"></select></div>
            <div class="field"><label>Plan</label><select id="ord-plan"></select></div>
            <div class="field"><label>Domain</label><input id="ord-domain" placeholder="newclient.com" required /></div>
            <div class="field"><label>Promo Code</label><input id="ord-promo" placeholder="Optional" /></div>
            <div><button type="submit" class="primary" style="width:100%;">Create Order</button></div>
          </form>
          <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Description</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody id="inv-tbody"></tbody></table></div>
        </div>

        <div id="bsub-tickets" class="card hidden">
          <h3>Support Tickets</h3>
          <form id="form-add-ticket" class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Tenant</label><select id="tkt-tenant"></select></div>
            <div class="field"><label>Subject</label><input id="tkt-subject" placeholder="DNS or SSL help" required /></div>
            <div class="field"><label>Message</label><input id="tkt-msg" placeholder="Initial message" required /></div>
            <div><button type="submit" class="primary" style="width:100%;">Open Ticket</button></div>
          </form>
          <div class="table-wrap"><table><thead><tr><th>Subject</th><th>Dept</th><th>Status</th><th>Replies</th><th>Action</th></tr></thead><tbody id="tkt-tbody"></tbody></table></div>
        </div>

        <div id="bsub-kb" class="grid grid-2 hidden">
          <div class="card">
            <h3>Knowledge Base Articles</h3>
            <form id="form-add-kb" class="grid" style="gap:8px;margin-bottom:12px;">
              <div class="form-grid">
                <div class="field"><label>Title</label><input id="kb-title" required /></div>
                <div class="field"><label>Category</label><input id="kb-cat" value="Hosting" /></div>
              </div>
              <div class="field"><label>Content</label><textarea id="kb-content" rows="2" required></textarea></div>
              <button type="submit" class="primary sm">Publish KB Article</button>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Title</th><th>Category</th><th></th></tr></thead><tbody id="kb-tbody"></tbody></table></div>
          </div>

          <div class="card">
            <h3>Service Announcements</h3>
            <form id="form-add-ann" class="grid" style="gap:8px;margin-bottom:12px;">
              <div class="form-grid">
                <div class="field"><label>Title</label><input id="ann-title" required /></div>
                <div class="field"><label>Level</label><select id="ann-level"><option value="info">Info</option><option value="warn">Warning</option><option value="maintenance">Maintenance</option></select></div>
              </div>
              <div class="field"><label>Message</label><textarea id="ann-body" rows="2" required></textarea></div>
              <button type="submit" class="primary sm">Post Announcement</button>
            </form>
            <div class="table-wrap"><table><thead><tr><th>Title</th><th>Level</th><th></th></tr></thead><tbody id="ann-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      <!-- TAB: RESELLERS -->
      <section class="tab-panel hidden" id="tab-resellers">
        <div class="card" style="margin-bottom:14px;">
          <h3>Create Reseller Partner</h3>
          <form id="form-add-reseller" class="form-grid">
            <div class="field"><label>Partner Name</label><input id="res-name" placeholder="Mitra Cloud ID" required /></div>
            <div class="field"><label>Brand Name</label><input id="res-brand" placeholder="MitraHost" required /></div>
            <div class="field"><label>Email</label><input id="res-email" placeholder="partner@mitra.id" required /></div>
            <div class="field"><label>Username</label><input id="res-user" placeholder="mitra1" required /></div>
            <div class="field"><label>Password</label><input id="res-pass" type="password" value="reseller123" /></div>
            <div class="field"><label>Max Clients</label><input id="res-maxc" type="number" value="25" /></div>
            <div class="field"><label>Max Sites</label><input id="res-maxs" type="number" value="100" /></div>
            <div class="field"><label>Commission %</label><input id="res-comm" type="number" value="15" /></div>
            <div><button type="submit" class="primary" style="width:100%;">Create Reseller</button></div>
          </form>
        </div>
        <div class="card">
          <h3>Reseller Partners &amp; Resource Pools</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Partner / Brand</th><th>Nameservers</th><th>Pool Quotas</th><th>Commission / Wallet</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody id="resellers-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>
      ` : ''}

      <!-- TAB: PLUGIN STORE -->
      <section class="tab-panel hidden" id="tab-plugins">
        <div class="card">
          <div class="card-header">
            <div>
              <h3>aaPanel-Style Plugin Marketplace &amp; Portal API Sync</h3>
              <div class="muted">Terhubung langsung ke PhoeniXServ Portal API untuk download, auto-sync versi terbaru, konfigurasi, dan eksekusi tool</div>
            </div>
            <div class="row">
              <input id="plg-search" placeholder="Search plugin..." style="width:190px;" oninput="renderPluginsTable()" />
              <button class="sm" onclick="openInstallRemotePluginModal()">+ Remote / URL Plugin</button>
              <button class="sm primary" onclick="syncPlugins()">Sync Catalog from Portal</button>
            </div>
          </div>
          <div class="subtabs" id="plg-cat-tabs">
            <button class="active" onclick="setPlgCat('all', this)">All</button>
            <button onclick="setPlgCat('installed', this)">Installed</button>
            <button onclick="setPlgCat('security', this)">Security</button>
            <button onclick="setPlgCat('database', this)">Database</button>
            <button onclick="setPlgCat('backup', this)">Backup</button>
            <button onclick="setPlgCat('monitoring', this)">Monitoring</button>
            <button onclick="setPlgCat('performance', this)">Performance</button>
          </div>
          <div class="table-wrap">
            <table><thead><tr><th>Plugin</th><th>Category &amp; Source</th><th>Tier</th><th>Version</th><th>State</th><th>Actions</th></tr></thead><tbody id="plugins-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <!-- TAB: PORTAL, SETTINGS & AUDIT -->
      <section class="tab-panel hidden" id="tab-portal">
        <div class="grid grid-2" style="margin-bottom:14px;">
          <div class="card">
            <h3>PhoeniXServ Portal &amp; License Integration</h3>
            <form id="form-portal-cfg" class="grid" style="gap:10px;">
              <div class="field"><label>Portal API URL</label><input id="ptl-url" /></div>
              <div class="field"><label>Cloud Node API Key</label><input id="ptl-key" placeholder="phx_..." /></div>
              <div class="field"><label>Cloud License Code</label><input id="ptl-lic" placeholder="PHX-CLOUD-..." /></div>
              <div class="row">
                <button type="submit" class="primary">Save Portal Config</button>
                <button type="button" onclick="pingPortal()">Ping Portal</button>
                <button type="button" class="success" onclick="verifyLicense()">Verify License</button>
                <button type="button" onclick="activateLicense()">Activate Code</button>
                <button type="button" onclick="sendHeartbeat()">Heartbeat</button>
              </div>
              <div class="row">
                <input id="ptl-req-msg" placeholder="License activation / upgrade note" style="flex:1;" />
                <button type="button" onclick="requestActivation()">Request Activation</button>
              </div>
            </form>
            <pre id="ptl-result" style="margin-top:12px;">Portal ready.</pre>
          </div>

          <div class="card">
            <h3>Panel Edition &amp; Runtime Settings</h3>
            <form id="form-panel-settings" class="grid" style="gap:10px;">
              <div class="form-grid">
                <div class="field"><label>Panel Title</label><input id="set-panel-name" /></div>
                <div class="field"><label>Node Hostname</label><input id="set-node-name" /></div>
              </div>
              <div class="form-grid">
                <div class="field"><label>Panel Edition Mode</label><select id="set-mode"><option value="individual">Individual (Self-Hosted, No WHMCS)</option><option value="business">Business (Full WHMCS + Reseller)</option></select></div>
                <div class="field"><label>Execution Mode</label><select id="set-exec"><option value="dry-run">Dry Run (Safe)</option><option value="systemd">Systemd Host (Live OS)</option></select></div>
                <div class="field"><label>Default Web Server</label><select id="set-ws"><option value="nginx">Nginx</option><option value="caddy">Caddy</option><option value="apache">Apache</option></select></div>
                <div class="field"><label>Default PHP</label><input id="set-php" /></div>
              </div>
              <div class="row">
                <label class="row"><input type="checkbox" id="set-waf" style="width:auto;" /> WAF</label>
                <label class="row"><input type="checkbox" id="set-f2b" style="width:auto;" /> Fail2Ban</label>
                <label class="row"><input type="checkbox" id="set-autosync" style="width:auto;" /> Auto-Sync Portal</label>
                <label class="row"><input type="checkbox" id="set-autoadd" style="width:auto;" /> Auto-Add Runtimes</label>
                <label class="row"><input type="checkbox" id="set-autoplg" style="width:auto;" /> Auto-Update Plugins</label>
                ${isBusiness ? '<label class="row"><input type="checkbox" id="set-clireg" style="width:auto;" /> Allow Client Sign-Up</label>' : ''}
              </div>
              <button type="submit" class="primary">Save Panel Settings</button>
            </form>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>Full Audit Log</h3>
            <input id="audit-search" placeholder="Filter audit log..." style="width:220px;" oninput="renderAuditTable()" />
          </div>
          <div class="table-wrap" style="max-height:300px;overflow:auto;">
            <table><thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th></tr></thead><tbody id="full-audit-tbody"></tbody></table>
          </div>
        </div>
      </section>
    </main>
  </div>

  <div class="modal-backdrop" id="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <div class="row between" style="margin-bottom:12px;">
        <h3 id="modal-title" style="margin:0;">Modal</h3>
        <button class="sm secondary" onclick="closeModal()">Close</button>
      </div>
      <div id="modal-body"></div>
    </div>
  </div>

  <script>
    ${CLIENT_COMMON_JS}
    const IS_BUSINESS = ${isBusiness ? 'true' : 'false'};
    let STATE = null;
    let CURRENT_DIR = '';
    let EDITING_FILE = '';
    let SVC_CAT = 'all';
    let PLG_CAT = 'all';

    function switchTab(tabId) {
      document.querySelectorAll('#admin-nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tabId));
      const activeBtn = document.querySelector('#admin-nav button[data-tab="' + tabId + '"]');
      if (activeBtn) document.getElementById('topbar-section-title').textContent = activeBtn.querySelector('.nav-left span').textContent;
      if (tabId === 'files') loadFiles();
      if (tabId === 'cron') loadAll();
      if (tabId === 'docker') loadContainers();
      if (tabId === 'overview') loadSystemInspect();
      const sb = document.querySelector('.sidebar');
      if (sb) sb.classList.remove('open');
    }
    document.querySelectorAll('#admin-nav button').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    document.getElementById('btn-logout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; });
    document.getElementById('btn-refresh-all').addEventListener('click', () => loadAll());
    document.getElementById('btn-quick-sync').addEventListener('click', async () => {
      try {
        toast('Running full Portal + Upstream auto-sync...');
        const r = await api('/api/portal/auto-sync-all', { method: 'POST' });
        await loadAll();
        toast('Auto-sync complete: +' + (r.catalog ? r.catalog.autoAddedCount : 0) + ' runtimes, ' + (r.plugins ? r.plugins.total : 0) + ' plugins', 'ok');
      } catch (e) { toast(e.message, 'danger'); }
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
          '<tr><td>' + esc(pr.pid) + '</td><td>' + esc(pr.command) + '</td><td>' + esc(pr.cpuPct) + '%</td><td>' + esc(pr.memPct) + '%</td><td><button class="xs danger" onclick="killProc(' + pr.pid + ')">Term</button></td></tr>'
        ).join('');
      } catch {}
    }
    async function killProc(pid) {
      confirmDialog('Terminate Process', 'Send SIGTERM to PID ' + pid + '?', async () => {
        try {
          await api('/api/system/processes/' + pid + '/kill', { method: 'POST', body: JSON.stringify({ signal: 'SIGTERM' }) });
          toast('Sent SIGTERM to ' + pid, 'ok');
          loadSystemInspect();
        } catch (e) { toast(e.message, 'danger'); }
      });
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

    function setSvcCat(cat, btn) {
      SVC_CAT = cat;
      document.querySelectorAll('#svc-cat-tabs button').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderServicesTable();
    }
    function setPlgCat(cat, btn) {
      PLG_CAT = cat;
      document.querySelectorAll('#plg-cat-tabs button').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderPluginsTable();
    }

    function renderSitesTable() {
      if (!STATE) return;
      const q = (document.getElementById('site-search')?.value || '').toLowerCase();
      const rows = STATE.sites.filter((s) => !q || s.domain.toLowerCase().includes(q));
      const tbody = document.getElementById('sites-tbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="' + (IS_BUSINESS ? 6 : 5) + '"><div class="empty-state">No websites match your filter.</div></td></tr>';
        return;
      }
      tbody.innerHTML = rows.map((site) => {
        const tenantName = (STATE.tenants.find((t) => t.id === site.tenantId) || {}).name || site.tenantId;
        return '<tr>' +
          '<td><strong>' + esc(site.domain) + '</strong><div class="muted">' + esc(site.docRoot) + '</div></td>' +
          (IS_BUSINESS ? '<td>' + esc(tenantName) + '</td>' : '') +
          '<td>' + esc(site.webServer) + ' · ' + esc(site.runtimeType) + ' ' + esc(site.phpVersion || '') + '</td>' +
          '<td>' + (site.sslEnabled ? '<span class="pill ok">HTTPS</span>' : '<span class="pill warn">HTTP</span>') + '</td>' +
          '<td><span class="pill ' + (site.status === 'active' ? 'ok' : 'danger') + '">' + esc(site.status) + '</span></td>' +
          '<td class="row">' +
            '<button class="sm" onclick="openSiteFiles(\\'' + esc(site.id) + '\\')">Files</button>' +
            '<button class="sm" onclick="openVhostEditor(\\'' + esc(site.id) + '\\')">Vhost Edit</button>' +
            '<button class="sm primary" onclick="openDeployAppModal(\\'' + esc(site.id) + '\\', \\'' + esc(site.domain) + '\\')">1-Click App</button>' +
            '<button class="sm" onclick="issueSsl(\\'' + esc(site.id) + '\\')">SSL</button>' +
            '<button class="sm danger" onclick="deleteSite(\\'' + esc(site.id) + '\\', \\'' + esc(site.domain) + '\\')">Del</button>' +
          '</td></tr>';
      }).join('');
    }

    function openSiteFiles(id) {
      const site = (STATE.sites || []).find((s) => s.id === id);
      if (!site) return;
      switchTab('files');
      const input = document.getElementById('fm-path');
      const path = site.docRoot || '';
      if (input) input.value = path;
      loadFiles(path);
    }

    function renderServicesTable() {
      if (!STATE) return;
      const list = STATE.services.filter((svc) => SVC_CAT === 'all' || svc.category === SVC_CAT);
      document.getElementById('services-tbody').innerHTML = list.map((svc) => {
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
    }

    function renderPluginsTable() {
      if (!STATE) return;
      const q = (document.getElementById('plg-search')?.value || '').toLowerCase();
      const list = STATE.plugins.filter((p) => {
        if (q && !(p.name + ' ' + p.slug + ' ' + p.description).toLowerCase().includes(q)) return false;
        if (PLG_CAT === 'all') return true;
        if (PLG_CAT === 'installed') return p.installed;
        return p.category === PLG_CAT;
      });
      const tbody = document.getElementById('plugins-tbody');
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">No plugins match this category. Try Sync Catalog from Portal.</div></td></tr>';
        return;
      }
      tbody.innerHTML = list.map((p) => {
        const tierClass = p.tier === 'free' ? 'ok' : 'pro';
        const srcBadge = p.source === 'portal' ? '<span class="pill info">Portal API</span>' : '<span class="pill">Built-in</span>';
        const updBadge = p.updateAvailable ? ' <span class="pill warn">Update: ' + esc(p.latestVersion) + '</span>' : '';
        return '<tr><td><strong>' + esc(p.name) + '</strong> <span class="muted">(' + esc(p.slug) + ')</span><div class="muted">' + esc(p.description) + '</div>' + (p.lastExecutionSummary ? '<div class="muted" style="color:#34d399;">Last run: ' + esc(p.lastExecutionSummary) + '</div>' : '') + '</td>' +
          '<td><div>' + esc(p.category) + '</div><div style="margin-top:3px;">' + srcBadge + '</div></td>' +
          '<td><span class="pill ' + tierClass + '">' + esc(p.tier) + '</span></td>' +
          '<td>' + esc(p.version) + updBadge + '</td>' +
          '<td><span class="pill ' + (p.enabled ? 'ok' : (p.installed ? 'warn' : '')) + '">' + (p.installed ? (p.enabled ? 'Enabled' : 'Disabled') : 'Available') + '</span></td>' +
          '<td class="row">' +
            (!p.installed
              ? '<button class="sm primary" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'install\\')">Install &amp; Sync</button>'
              : (p.updateAvailable ? '<button class="sm warn" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'update\\')">Update</button>' : '') +
                (p.enabled ? '<button class="sm success" onclick="openPluginRunModal(\\'' + esc(p.slug) + '\\')">Run Tool</button>' : '') +
                '<button class="sm" onclick="openPluginConfigModal(\\'' + esc(p.slug) + '\\')">Config</button>' +
                '<button class="sm secondary" onclick="viewPluginArtifact(\\'' + esc(p.slug) + '\\')">Manifest</button>' +
                '<button class="sm" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'toggle\\')">' + (p.enabled ? 'Disable' : 'Enable') + '</button>' +
                '<button class="sm danger" onclick="pluginAct(\\'' + esc(p.slug) + '\\', \\'uninstall\\')">Uninstall</button>') +
          '</td></tr>';
      }).join('');
    }

    function renderAuditTable() {
      if (!STATE) return;
      const q = (document.getElementById('audit-search')?.value || '').toLowerCase();
      const rows = STATE.auditLogs.filter((a) => !q || (a.actor + ' ' + a.action + ' ' + (a.target || '')).toLowerCase().includes(q));
      document.getElementById('full-audit-tbody').innerHTML = rows.map((a) =>
        '<tr><td>' + esc(a.createdAt.slice(0, 19).replace('T', ' ')) + '</td><td>' + esc(a.actor) + '</td><td>' + esc(a.role) + '</td><td><code>' + esc(a.action) + '</code></td><td>' + esc(a.target || '') + '</td></tr>'
      ).join('');
    }

    let TELEMETRY_HISTORY = { cpu: [], mem: [], max: 36 };
    let TELEMETRY_DISPLAY = { cpu: [], mem: [] };
    let TELEMETRY_RAF = 0;
    let TELEMETRY_TARGET = null;

    function pushTelemetryHistory(tel) {
      TELEMETRY_TARGET = tel;
      var cores = Math.max(1, tel.cpu.cores || 1);
      var cpuPct = Math.max(0, Math.min(100, Math.round(((tel.cpu.load1m || 0) / cores) * 100)));
      var memPct = Math.max(0, Math.min(100, tel.memory.usedPct || 0));
      TELEMETRY_HISTORY.cpu.push(cpuPct);
      TELEMETRY_HISTORY.mem.push(memPct);
      while (TELEMETRY_HISTORY.cpu.length > TELEMETRY_HISTORY.max) {
        TELEMETRY_HISTORY.cpu.shift();
        TELEMETRY_HISTORY.mem.shift();
      }
      while (TELEMETRY_DISPLAY.cpu.length < TELEMETRY_HISTORY.cpu.length) {
        TELEMETRY_DISPLAY.cpu.unshift(TELEMETRY_HISTORY.cpu[0]);
        TELEMETRY_DISPLAY.mem.unshift(TELEMETRY_HISTORY.mem[0]);
      }
      while (TELEMETRY_DISPLAY.cpu.length > TELEMETRY_HISTORY.cpu.length) {
        TELEMETRY_DISPLAY.cpu.shift();
        TELEMETRY_DISPLAY.mem.shift();
      }
      animateTelemetryChart();
    }
    function animateTelemetryChart() {
      cancelAnimationFrame(TELEMETRY_RAF);
      var started = performance.now();
      var fromCpu = TELEMETRY_DISPLAY.cpu.slice();
      var fromMem = TELEMETRY_DISPLAY.mem.slice();
      var toCpu = TELEMETRY_HISTORY.cpu.slice();
      var toMem = TELEMETRY_HISTORY.mem.slice();
      var frame = function (now) {
        var t = Math.min(1, (now - started) / 520);
        var eased = 1 - Math.pow(1 - t, 3);
        TELEMETRY_DISPLAY.cpu = toCpu.map(function (v, i) { return (fromCpu[i] || 0) + (v - (fromCpu[i] || 0)) * eased; });
        TELEMETRY_DISPLAY.mem = toMem.map(function (v, i) { return (fromMem[i] || 0) + (v - (fromMem[i] || 0)) * eased; });
        drawTelemetryChart();
        if (t < 1) TELEMETRY_RAF = requestAnimationFrame(frame);
      };
      TELEMETRY_RAF = requestAnimationFrame(frame);
    }
    function drawTelemetryChart() {
      var board = document.getElementById('perf-chart');
      if (!board) return;
      var w = 660;
      var h = 160;
      var padX = 8;
      var padY = 12;
      var n = Math.max(2, TELEMETRY_DISPLAY.cpu.length);
      var xAt = function (i) { return padX + (i * (w - padX * 2)) / (n - 1); };
      var yAt = function (v) { return h - padY - (v / 100) * (h - padY * 2); };
      var toPts = function (values) {
        return values.map(function (v, i) { return xAt(i).toFixed(1) + ',' + yAt(v).toFixed(1); }).join(' ');
      };
      var cpuPts = toPts(TELEMETRY_DISPLAY.cpu);
      var memPts = toPts(TELEMETRY_DISPLAY.mem);
      var memArea = 'M' + xAt(0).toFixed(1) + ',' + yAt(TELEMETRY_DISPLAY.mem[0] || 0).toFixed(1);
      for (var i = 1; i < TELEMETRY_DISPLAY.mem.length; i++) {
        memArea += ' L' + xAt(i).toFixed(1) + ',' + yAt(TELEMETRY_DISPLAY.mem[i]).toFixed(1);
      }
      var lastIdx = TELEMETRY_DISPLAY.cpu.length - 1;
      var lastCpu = lastIdx >= 0 ? [xAt(lastIdx).toFixed(1), yAt(TELEMETRY_DISPLAY.cpu[lastIdx]).toFixed(1)] : null;
      var lastMem = lastIdx >= 0 ? [xAt(lastIdx).toFixed(1), yAt(TELEMETRY_DISPLAY.mem[lastIdx]).toFixed(1)] : null;
      memArea += ' L' + xAt(lastIdx).toFixed(1) + ',' + (h - padY) + ' L' + xAt(0).toFixed(1) + ',' + (h - padY) + ' Z';
      var grid = [25, 50, 75].map(function (p) {
        return '<line class="chart-grid-line" x1="0" y1="' + yAt(p) + '" x2="' + w + '" y2="' + yAt(p) + '"></line>';
      }).join('');
      board.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
        '<defs><linearGradient id="chartMemFill" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#a78bfa" stop-opacity="0.34"></stop>' +
        '<stop offset="100%" stop-color="#a78bfa" stop-opacity="0"></stop></linearGradient></defs>' +
        grid +
        '<path d="' + memArea + '" fill="url(#chartMemFill)"></path>' +
        '<polyline points="' + memPts + '" class="chart-line mem"></polyline>' +
        '<polyline points="' + cpuPts + '" class="chart-line cpu"></polyline>' +
        (lastCpu ? '<circle cx="' + lastCpu[0] + '" cy="' + lastCpu[1] + '" r="4.5" class="chart-dot cpu"></circle>' : '') +
        (lastMem ? '<circle cx="' + lastMem[0] + '" cy="' + lastMem[1] + '" r="3.5" class="chart-dot mem"></circle>' : '') +
        '</svg>';
    }
    function renderTelemetryCards(tel) {
      var cards = [
        { title: 'CPU Load', val: tel.cpu.load1m.toFixed(2), unit: 'load', pct: Math.min(100, Math.round((tel.cpu.load1m / Math.max(1, tel.cpu.cores)) * 100)), sub: tel.cpu.cores + ' vCPU · ' + tel.platform },
        { title: 'Memory Usage', val: tel.memory.usedPct, unit: '%', pct: tel.memory.usedPct, sub: tel.memory.usedMb + ' / ' + tel.memory.totalMb + ' MB' },
        { title: 'Disk Storage', val: tel.disk.usedPct, unit: '%', pct: tel.disk.usedPct, sub: tel.disk.usedGb + ' / ' + tel.disk.totalGb + ' GB' },
        {
          title: IS_BUSINESS ? 'Clients / Websites' : 'Websites / Runtimes',
          val: IS_BUSINESS ? (tel.counts.tenants + ' / ' + tel.counts.sites) : (tel.counts.sites + ' / ' + tel.counts.servicesRunning),
          unit: '',
          pct: tel.counts.servicesTotal > 0 ? Math.round((tel.counts.servicesRunning / tel.counts.servicesTotal) * 100) : 0,
          sub: 'Running services: ' + tel.counts.servicesRunning + '/' + tel.counts.servicesTotal
        }
      ];
      document.getElementById('telemetry-cards').innerHTML = cards.map(function (c) {
        return '<div class="card stat-card"><div class="muted">' + esc(c.title) + '</div>' +
          '<div class="metric-val">' + esc(c.val) + (c.unit ? '<span class="unit">' + esc(c.unit) + '</span>' : '') + '</div>' +
          '<div class="bar"><span style="width:' + c.pct + '%"></span></div>' +
          '<div class="muted" style="margin-top:6px;">' + esc(c.sub) + '</div></div>';
      }).join('');
    }
    function updateGauges(tel) {
      var circumference = 301.6;
      var memPct = tel.memory.usedPct || 0;
      var diskPct = tel.disk.usedPct || 0;
      var memRing = document.getElementById('gauge-mem-ring');
      var diskRing = document.getElementById('gauge-disk-ring');
      if (memRing) memRing.style.strokeDashoffset = String(circumference * (1 - memPct / 100));
      if (diskRing) diskRing.style.strokeDashoffset = String(circumference * (1 - diskPct / 100));
      if (memRing) memRing.style.stroke = memPct > 85 ? '#ef4444' : (memPct > 70 ? '#f59e0b' : '#38bdf8');
      if (diskRing) diskRing.style.stroke = diskPct > 85 ? '#ef4444' : (diskPct > 70 ? '#f59e0b' : '#a78bfa');
      var memVal = document.getElementById('gauge-mem-val');
      var diskVal = document.getElementById('gauge-disk-val');
      if (memVal) memVal.textContent = memPct + '%';
      if (diskVal) diskVal.textContent = diskPct + '%';
      var memSub = document.getElementById('gauge-mem-sub');
      var diskSub = document.getElementById('gauge-disk-sub');
      if (memSub) memSub.textContent = tel.memory.usedMb + ' / ' + tel.memory.totalMb + ' MB';
      if (diskSub) diskSub.textContent = tel.disk.usedGb + ' / ' + tel.disk.totalGb + ' GB';
      var foot = document.getElementById('gauge-foot');
      if (foot) foot.textContent = 'Load 1m: ' + tel.cpu.load1m.toFixed(2) + ' · 5m: ' + tel.cpu.load5m.toFixed(2) + ' · 15m: ' + tel.cpu.load15m.toFixed(2) + ' · Uptime ' + Math.round(tel.uptimeSec / 3600) + 'h';
      var node = document.getElementById('gauge-node');
      if (node) node.textContent = tel.hostname;
    }
    async function refreshLiveTelemetry() {
      try {
        var tel = await api('/api/telemetry');
        pushTelemetryHistory(tel);
        renderTelemetryCards(tel);
        updateGauges(tel);
        var updated = document.getElementById('chart-updated');
        if (updated) updated.textContent = 'live · ' + new Date().toLocaleTimeString();
      } catch (err) { /* keep last sample */ }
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
      document.getElementById('nav-plg-count').textContent = String(s.plugins.filter((p) => p.installed).length);
      if (IS_BUSINESS) {
        const invEl = document.getElementById('nav-inv-count');
        const resEl = document.getElementById('nav-res-count');
        if (invEl) invEl.textContent = String(s.invoices.filter((i) => i.status !== 'paid').length);
        if (resEl) resEl.textContent = String((s.resellers || []).length);
      }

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
        bannerEl.innerHTML = '<div class="row between"><div>' + msgs.join(' &nbsp;|&nbsp; ') + '</div><div class="row"><button class="sm success" onclick="upgradeAllServices()">1-Click Upgrade Runtimes</button><button class="sm" onclick="switchTab(\\'services\\')">View</button></div></div>';
        bannerEl.classList.remove('hidden');
      } else {
        bannerEl.classList.add('hidden');
      }

      if (tel) {
        renderTelemetryCards(tel);
        updateGauges(tel);
        pushTelemetryHistory(tel);
      }

      document.getElementById('overview-license-box').innerHTML =
        '<div class="row"><span class="pill ' + (lic.valid ? 'ok' : 'warn') + '">Plan: ' + esc(lic.plan) + ' (' + (lic.valid ? 'verified' : 'unverified') + ')</span>' +
        '<span class="pill ' + (lic.proPluginsEnabled ? 'pro' : '') + '">Pro Plugins: ' + (lic.proPluginsEnabled ? 'Unlocked' : 'Locked') + '</span>' +
        '<span class="pill info">Edition: ' + esc(s.panelSettings.panelMode) + '</span></div>' +
        '<div class="muted" style="margin-top:8px;">Portal: <code>' + esc(s.portal.apiUrl) + '</code> · Max Sites: ' + esc(lic.maxDomains) + (IS_BUSINESS ? (' · Max Tenants: ' + esc(lic.maxTenants)) : '') + '</div>';

      document.getElementById('overview-audit-tbody').innerHTML = s.auditLogs.slice(0, 8).map((a) =>
        '<tr><td>' + esc(a.createdAt.slice(0, 19).replace('T', ' ')) + '</td><td>' + esc(a.actor) + '</td><td><code>' + esc(a.action) + '</code></td><td>' + esc(a.target || '') + '</td></tr>'
      ).join('');
      renderAuditTable();

      ['site-tenant', 'dns-tenant', 'mail-tenant', 'db-tenant', 'ftp-tenant', 'ord-tenant', 'tkt-tenant'].forEach(fillTenantSelect);
      ['ten-plan', 'ord-plan'].forEach(fillPlanSelect);

      renderSitesTable();
      renderServicesTable();
      renderPluginsTable();

      document.getElementById('dns-tbody').innerHTML = (s.dnsZones || []).map((z) =>
        '<tr><td><strong>' + esc(z.domain) + '</strong><div class="muted">' + esc(z.nameservers.join(', ')) + '</div></td>' +
        '<td>' + esc(z.records.length) + ' records</td>' +
        '<td class="row"><button class="sm" onclick="openDnsRecordsModal(\\'' + esc(z.id) + '\\')">Records</button><button class="sm" onclick="viewBindZone(\\'' + esc(z.id) + '\\')">BIND</button><button class="sm danger" onclick="deleteDnsZone(\\'' + esc(z.id) + '\\')">Del</button></td></tr>'
      ).join('');

      document.getElementById('mail-tbody').innerHTML = (s.emailAccounts || []).map((m) =>
        '<tr><td><strong>' + esc(m.address) + '</strong></td><td>' + esc(m.domain) + '</td><td>' + esc(m.quotaMb) + ' MB</td><td><span class="pill ok">' + esc(m.status) + '</span></td><td><button class="sm danger" onclick="deleteMail(\\'' + esc(m.id) + '\\')">Del</button></td></tr>'
      ).join('');

      document.getElementById('db-tbody').innerHTML = s.databases.map((d) =>
        '<tr><td><strong>' + esc(d.name) + '</strong></td><td>' + esc(d.engine) + '</td><td>' + esc(d.username) + '</td><td>' + esc(d.port) + '</td><td class="row"><button class="sm" onclick="viewDbConn(\\'' + esc(d.id) + '\\')">Conn</button><button class="sm" onclick="dbQuery(\\'' + esc(d.id) + '\\')">Query</button><button class="sm" onclick="dbRotate(\\'' + esc(d.id) + '\\')">Rotate</button><button class="sm" onclick="dbImport(\\'' + esc(d.id) + '\\')">Import</button><button class="sm" onclick="dbExport(\\'' + esc(d.id) + '\\')">Export</button><button class="sm" onclick="dbPma(\\'' + esc(d.id) + '\\')">phpMyAdmin</button><button class="sm danger" onclick="deleteDb(\\'' + esc(d.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('ftp-tbody').innerHTML = s.ftpAccounts.map((f) =>
        '<tr><td><strong>' + esc(f.username) + '</strong></td><td>' + esc(f.homeDir) + '</td><td>' + esc(f.quotaMb) + ' MB</td><td><span class="pill ok">' + esc(f.status) + '</span></td><td><button class="sm danger" onclick="deleteFtp(\\'' + esc(f.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('cron-tbody').innerHTML = s.cronJobs.map((c) =>
        '<tr><td><strong>' + esc(c.name) + '</strong><div class="muted"><code>' + esc(c.command) + '</code></div></td><td><code>' + esc(c.schedule) + '</code></td><td>' + (c.enabled ? '<span class="pill ok">enabled</span>' : '<span class="pill warn">disabled</span>') + '</td><td>' + esc(c.lastOutput || 'Never run') + '</td><td class="row"><button class="sm success" onclick="runCron(\\'' + esc(c.id) + '\\')">Run</button><button class="sm" onclick="editCron(\\'' + esc(c.id) + '\\')">Edit</button><button class="sm" onclick="toggleCron(\\'' + esc(c.id) + '\\', ' + (c.enabled ? 'false' : 'true') + ')">' + (c.enabled ? 'Disable' : 'Enable') + '</button><button class="sm danger" onclick="deleteCron(\\'' + esc(c.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('fw-tbody').innerHTML = s.firewallRules.map((r) =>
        '<tr><td>' + esc(r.port) + '</td><td>' + esc(r.protocol) + '</td><td><span class="pill ' + (r.action === 'allow' ? 'ok' : 'danger') + '">' + esc(r.action) + '</span></td><td>' + esc(r.source) + '</td><td><button class="sm danger" onclick="deleteFw(\\'' + esc(r.id) + '\\')">Del</button></td></tr>'
      ).join('');
      document.getElementById('bkp-tbody').innerHTML = s.backups.map((b) =>
        '<tr><td><strong>' + esc(b.label) + '</strong>' + (b.sha256 ? '<div class="muted mono">' + esc(b.sha256.slice(0, 12)) + '...</div>' : '') + '</td><td>' + esc(b.scope) + '</td><td>' + esc(b.sizeKb || 0) + ' KB</td><td class="row">' +
        '<button class="sm" onclick="downloadBkp(\\'' + esc(b.id) + '\\')">Download</button>' +
        (b.fileName ? '<button class="sm warn" onclick="restoreBkp(\\'' + esc(b.id) + '\\')">Restore</button>' : '') +
        '<button class="sm danger" onclick="deleteBkp(\\'' + esc(b.id) + '\\')">Del</button></td></tr>'
      ).join('');

      if (IS_BUSINESS) {
        document.getElementById('plans-tbody').innerHTML = s.plans.map((p) =>
          '<tr><td><strong>' + esc(p.name) + '</strong></td><td>$' + esc(p.priceMonthly) + '/mo</td><td>' + esc(p.maxSites) + ' sites / ' + esc(p.maxDatabases) + ' DBs</td><td><button class="sm danger" onclick="deletePlan(\\'' + esc(p.id) + '\\')">Del</button></td></tr>'
        ).join('');
        document.getElementById('promos-tbody').innerHTML = (s.promoCodes || []).map((pr) =>
          '<tr><td><code>' + esc(pr.code) + '</code></td><td>' + esc(pr.discountPct) + '%</td><td>' + esc(pr.usedCount) + '/' + esc(pr.maxUses) + '</td><td><button class="sm danger" onclick="deletePromo(\\'' + esc(pr.id) + '\\')">Del</button></td></tr>'
        ).join('');
        document.getElementById('tenants-tbody').innerHTML = s.tenants.map((t) =>
          '<tr><td><strong>' + esc(t.name) + '</strong><div class="muted">' + esc(t.email) + '</div></td><td>' + esc(t.planId) + ' (' + esc(t.diskUsedMb) + ' MB)</td><td>$' + esc(t.walletBalance || 0) + '</td><td><span class="pill ' + (t.status === 'active' ? 'ok' : 'danger') + '">' + esc(t.status) + '</span></td>' +
          '<td class="row"><button class="sm" onclick="addTenantFunds(\\'' + esc(t.id) + '\\')">+Credit</button><button class="sm ' + (t.status === 'active' ? 'warn' : 'success') + '" onclick="toggleTenant(\\'' + esc(t.id) + '\\', \\'' + (t.status === 'active' ? 'suspend' : 'unsuspend') + '\\')">' + (t.status === 'active' ? 'Suspend' : 'Unsuspend') + '</button></td></tr>'
        ).join('');
        document.getElementById('inv-tbody').innerHTML = s.invoices.map((i) =>
          '<tr><td><strong>' + esc(i.number) + '</strong></td><td>' + esc(i.description) + '</td><td>$' + esc(i.total) + '</td><td><span class="pill ' + (i.status === 'paid' ? 'ok' : (i.status === 'overdue' ? 'danger' : 'warn')) + '">' + esc(i.status) + '</span></td>' +
          '<td class="row"><button class="sm" onclick="viewReceipt(\\'' + esc(i.id) + '\\')">Receipt</button>' + (i.status !== 'paid' ? '<button class="sm success" onclick="payInvoice(\\'' + esc(i.id) + '\\')">Pay &amp; Provision</button>' : '') + '</td></tr>'
        ).join('');
        document.getElementById('tkt-tbody').innerHTML = s.tickets.map((t) =>
          '<tr><td><strong>' + esc(t.subject) + '</strong></td><td>' + esc(t.department) + '</td><td><span class="pill ' + (t.status === 'closed' ? '' : (t.status === 'answered' ? 'ok' : 'warn')) + '">' + esc(t.status) + '</span></td><td>' + esc(t.messages.length) + '</td><td><button class="sm" onclick="openTicketModal(\\'' + esc(t.id) + '\\')">Reply</button></td></tr>'
        ).join('');
        document.getElementById('kb-tbody').innerHTML = (s.kbArticles || []).map((k) =>
          '<tr><td>' + esc(k.title) + '</td><td>' + esc(k.category) + '</td><td><button class="sm danger" onclick="deleteKb(\\'' + esc(k.id) + '\\')">Del</button></td></tr>'
        ).join('');
        document.getElementById('ann-tbody').innerHTML = (s.announcements || []).map((a) =>
          '<tr><td>' + esc(a.title) + '</td><td><span class="pill ' + (a.level === 'info' ? 'info' : 'warn') + '">' + esc(a.level) + '</span></td><td><button class="sm danger" onclick="deleteAnn(\\'' + esc(a.id) + '\\')">Del</button></td></tr>'
        ).join('');
        document.getElementById('resellers-tbody').innerHTML = (s.resellers || []).map((r) =>
          '<tr><td><strong>' + esc(r.brandName) + '</strong><div class="muted">' + esc(r.name) + ' · ' + esc(r.email) + '</div></td>' +
          '<td><code>' + esc((r.nameservers || []).join(', ')) + '</code></td>' +
          '<td>' + esc(r.maxClients) + ' clients / ' + esc(r.maxSites) + ' sites</td>' +
          '<td>' + esc(r.commissionPct) + '% · $' + esc(r.walletBalance) + '</td>' +
          '<td><span class="pill ' + (r.status === 'active' ? 'ok' : 'danger') + '">' + esc(r.status) + '</span></td>' +
          '<td class="row"><button class="sm ' + (r.status === 'active' ? 'warn' : 'success') + '" onclick="toggleReseller(\\'' + esc(r.id) + '\\', \\'' + (r.status === 'active' ? 'suspend' : 'unsuspend') + '\\')">' + (r.status === 'active' ? 'Suspend' : 'Unsuspend') + '</button></td></tr>'
        ).join('');
      }

      document.getElementById('ptl-url').value = s.portal.apiUrl || '';
      document.getElementById('ptl-key').value = s.portal.apiKey || '';
      document.getElementById('ptl-lic').value = s.portal.licenseCode || '';
      document.getElementById('set-panel-name').value = s.panelSettings.panelName;
      document.getElementById('set-node-name').value = s.panelSettings.hostname;
      document.getElementById('set-mode').value = s.panelSettings.panelMode || 'business';
      document.getElementById('set-exec').value = s.panelSettings.execMode;
      document.getElementById('set-ws').value = s.panelSettings.defaultWebServer;
      document.getElementById('set-php').value = s.panelSettings.defaultPhpVersion;
      document.getElementById('set-waf').checked = Boolean(s.panelSettings.wafEnabled);
      document.getElementById('set-f2b').checked = Boolean(s.panelSettings.fail2banEnabled);
      document.getElementById('set-autosync').checked = s.panelSettings.autoSyncCatalog !== false;
      document.getElementById('set-autoadd').checked = s.panelSettings.autoAddNewVersions !== false;
      document.getElementById('set-autoplg').checked = Boolean(s.panelSettings.autoUpdatePlugins);
      const clireg = document.getElementById('set-clireg');
      if (clireg) clireg.checked = s.panelSettings.allowClientRegistration !== false;
    }

    document.getElementById('form-add-site').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/hosting/sites', {
          method: 'POST',
          body: JSON.stringify({
            domain: document.getElementById('site-domain').value,
            tenantId: document.getElementById('site-tenant')?.value,
            webServer: document.getElementById('site-webserver').value,
            runtimeType: document.getElementById('site-runtime').value,
            phpVersion: document.getElementById('site-php').value,
            proxyTarget: document.getElementById('site-proxy').value,
            sslEnabled: document.getElementById('site-ssl').value === '1',
            forceHttps: document.getElementById('site-ssl').value === '1'
          })
        });
        toast('Website deployed: ' + res.domain, 'ok');
        document.getElementById('site-domain').value = '';
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    });

    async function issueSsl(id) {
      try {
        const r = await api('/api/hosting/sites/' + encodeURIComponent(id) + '/ssl', { method: 'POST', body: JSON.stringify({ issuer: 'letsencrypt', forceHttps: true }) });
        toast('SSL issued (' + (r.certificate ? r.certificate.method : 'ok') + ')', 'ok');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    }
    function deleteSite(id, domain) {
      confirmDialog('Delete Website', 'Delete website ' + domain + '? Vhost & site records will be removed.', async () => {
        await api('/api/hosting/sites/' + encodeURIComponent(id), { method: 'DELETE' });
        toast('Website deleted', 'ok');
        await loadAll();
      });
    }
    async function openVhostEditor(id) {
      const data = await api('/api/hosting/sites/' + encodeURIComponent(id) + '/vhost');
      openModal('Vhost Editor — ' + data.domain,
        '<p class="muted">File: <code>' + esc(data.vhostPath) + '</code></p>' +
        '<div id="vhost-monaco" style="height:360px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;"></div>' +
        '<textarea id="vhost-edit-ta" rows="12" class="mono hidden">' + esc(data.content) + '</textarea>' +
        '<div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="primary" onclick="saveVhostConfig(\\'' + esc(id) + '\\')">Save Vhost</button></div>'
      );
      const ta = document.getElementById('vhost-edit-ta');
      const box = document.getElementById('vhost-monaco');
      const lang = fmLanguageForPath(data.vhostPath);
      if (window.__vhostMonacoEditor) { try { window.__vhostMonacoEditor.dispose(); } catch (e) {} window.__vhostMonacoEditor = null; }
      if (typeof require === 'function' && box) {
        try {
          if (!window.__vhostMonacoEditor) {
            require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });
            require(['vs/editor/editor.main'], function () {
              window.__vhostMonacoEditor = monaco.editor.create(box, { value: ta.value, language: lang, theme: 'vs-dark', automaticLayout: true });
            });
          } else {
            window.__vhostMonacoEditor.setValue(ta.value);
            try { monaco.editor.setModelLanguage(window.__vhostMonacoEditor.getModel(), lang); } catch (e) {}
          }
        } catch (e) { if (ta) ta.classList.remove('hidden'); }
      } else if (ta) {
        ta.classList.remove('hidden');
      }
    }
    async function saveVhostConfig(id) {
      const content = window.__vhostMonacoEditor ? window.__vhostMonacoEditor.getValue() : document.getElementById('vhost-edit-ta').value;
      await api('/api/hosting/sites/' + encodeURIComponent(id) + '/vhost', { method: 'PUT', body: JSON.stringify({ content: content }) });
      closeModal();
      toast('VirtualHost saved', 'ok');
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
      toast('Deployed ' + tpl + ': ' + r.deployedFiles.join(', '), 'ok');
      await loadAll();
    }

    document.getElementById('form-add-dns').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/dns/zones', { method: 'POST', body: JSON.stringify({ domain: document.getElementById('dns-domain').value, ipAddress: document.getElementById('dns-ip').value, tenantId: document.getElementById('dns-tenant')?.value }) });
        toast('DNS zone created', 'ok');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    });
    async function deleteDnsZone(id) { await api('/api/dns/zones/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function viewBindZone(id) {
      const res = await fetch('/api/dns/zones/' + encodeURIComponent(id) + '/bind');
      const text = await res.text();
      openModal('BIND RFC-1035 Zone File', '<div id="bind-monaco" style="height:360px;border:1px solid var(--border);border-radius:8px;"></div>');
      const box = document.getElementById('bind-monaco');
      if (window.__bindMonacoEditor) { try { window.__bindMonacoEditor.dispose(); } catch (e) {} window.__bindMonacoEditor = null; }
      if (typeof require === 'function' && box) {
        try {
          if (!window.__bindMonacoEditor) {
            require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });
            require(['vs/editor/editor.main'], function () {
              window.__bindMonacoEditor = monaco.editor.create(box, { value: text, language: 'plaintext', theme: 'vs-dark', automaticLayout: true, readOnly: true });
            });
          } else {
            window.__bindMonacoEditor.setValue(text);
            window.__bindMonacoEditor.updateOptions({ readOnly: true });
          }
        } catch (e) {
          box.innerHTML = '<pre>' + esc(text) + '</pre>';
        }
      } else if (box) {
        box.innerHTML = '<pre>' + esc(text) + '</pre>';
      }
    }
    function openDnsRecordsModal(id) {
      const z = (STATE.dnsZones || []).find((x) => x.id === id);
      if (!z) return;
      const rows = z.records.map((r) => '<tr><td>' + esc(r.type) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.value) + '</td><td>' + esc(r.ttl) + '</td><td><button class="xs danger" onclick="delDnsRec(\\'' + esc(z.id) + '\\', \\'' + esc(r.id) + '\\')">Del</button></td></tr>').join('');
      openModal('DNS Records — ' + z.domain,
        '<div class="form-grid" style="margin-bottom:10px;"><select id="rec-type"><option>A</option><option>AAAA</option><option>CNAME</option><option>MX</option><option>TXT</option><option>SRV</option></select><input id="rec-name" placeholder="@ or www" /><input id="rec-val" placeholder="127.0.0.1" /><input id="rec-ttl" type="number" value="300" /><button class="sm primary" onclick="addDnsRec(\\'' + esc(z.id) + '\\')">Add</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Type</th><th>Name</th><th>Value</th><th>TTL</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      );
    }
    async function addDnsRec(id) {
      await api('/api/dns/zones/' + encodeURIComponent(id) + '/records', { method: 'POST', body: JSON.stringify({ type: document.getElementById('rec-type').value, name: document.getElementById('rec-name').value, value: document.getElementById('rec-val').value, ttl: Number(document.getElementById('rec-ttl').value || 300) }) });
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
        await api('/api/email/accounts', { method: 'POST', body: JSON.stringify({ address: document.getElementById('mail-addr').value, password: document.getElementById('mail-pass').value, quotaMb: Number(document.getElementById('mail-quota').value), tenantId: document.getElementById('mail-tenant')?.value }) });
        toast('Email account created', 'ok');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    });
    async function deleteMail(id) { await api('/api/email/accounts/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    async function detectServiceUpdates(autoAdd) {
      toast(autoAdd ? 'Detecting & auto-adding latest runtime versions...' : 'Detecting runtime updates...');
      const r = await api('/api/services/detect-updates', { method: 'POST', body: JSON.stringify({ autoAdd: Boolean(autoAdd) }) });
      await loadAll();
      toast(autoAdd ? ('Auto-added +' + (r.autoAddedCount || 0) + ' new versions') : ('Detected ' + (r.newVersions || []).length + ' new catalog versions'), 'ok');
    }
    async function upgradeAllServices() {
      const r = await api('/api/services/upgrade-all', { method: 'POST' });
      await loadAll();
      toast('Upgraded ' + (r.upgraded || []).length + ' runtimes to latest', 'ok');
    }
    async function probeHostBinaries() { const r = await api('/api/services/probe', { method: 'POST' }); toast('Probed ' + r.probed.filter((x) => x.found).length + ' binaries on host', 'ok'); await loadAll(); }
    async function svcAction(id, action) {
      try {
        const verEl = document.getElementById('svc-ver-' + id);
        await api('/api/services/' + encodeURIComponent(id) + '/' + action, { method: 'POST', body: JSON.stringify({ version: verEl ? verEl.value : undefined }) });
        toast('Service ' + id + ': ' + action, 'ok');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function viewSvcLogs(id) {
      const r = await api('/api/services/' + encodeURIComponent(id) + '/logs');
      openModal('Service Logs — ' + r.app, '<pre>' + esc(r.logs) + '</pre>');
    }
    async function editSvcConfig(id) {
      const r = await api('/api/services/' + encodeURIComponent(id) + '/config');
      openModal('Config Editor — ' + r.app, '<p class="muted">' + esc(r.path) + '</p><div id="svc-monaco" style="height:360px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;"></div><textarea id="svc-cfg-ta" rows="12" class="mono hidden">' + esc(r.content) + '</textarea><div class="row" style="margin-top:8px;justify-content:flex-end;"><button class="primary" onclick="saveSvcCfg(\\'' + esc(id) + '\\')">Save Config</button></div>');
      const ta = document.getElementById('svc-cfg-ta');
      const box = document.getElementById('svc-monaco');
      const lang = fmLanguageForPath(r.path);
      if (window.__svcMonacoEditor) { try { window.__svcMonacoEditor.dispose(); } catch (e) {} window.__svcMonacoEditor = null; }
      if (typeof require === 'function' && box) {
        try {
          if (!window.__svcMonacoEditor) {
            require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });
            require(['vs/editor/editor.main'], function () {
              window.__svcMonacoEditor = monaco.editor.create(box, { value: ta.value, language: lang, theme: 'vs-dark', automaticLayout: true });
            });
          } else {
            window.__svcMonacoEditor.setValue(ta.value);
            try { monaco.editor.setModelLanguage(window.__svcMonacoEditor.getModel(), lang); } catch (e) {}
          }
        } catch (e) { if (ta) ta.classList.remove('hidden'); }
      } else if (ta) {
        ta.classList.remove('hidden');
      }
    }
    async function saveSvcCfg(id) {
      const content = window.__svcMonacoEditor ? window.__svcMonacoEditor.getValue() : document.getElementById('svc-cfg-ta').value;
      await api('/api/services/' + encodeURIComponent(id) + '/config', { method: 'PUT', body: JSON.stringify({ content: content }) });
      closeModal();
      toast('Service config saved', 'ok');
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
    async function cntAct(id, action) { await api('/api/docker/containers/' + encodeURIComponent(id) + '/' + action, { method: 'POST' }); loadContainers(); }
    let TERM_CWD = '';
    let TERM_HISTORY = [];
    let TERM_HISTORY_INDEX = -1;

    function termPromptPath() { return TERM_CWD ? '/' + TERM_CWD : '~'; }
    function termSetCwd() {
      var el = document.getElementById('term-cwd');
      if (el) el.textContent = termPromptPath();
      var mode = document.getElementById('term-mode-pill');
      if (mode && STATE) mode.textContent = STATE.panelSettings.execMode;
    }
    function termAnsi(raw) {
      var text = esc(raw == null ? '' : raw);
      var marker = String.fromCharCode(27) + '[';
      var out = '';
      var idx = 0;
      var open = false;
      while (idx < text.length) {
        var start = text.indexOf(marker, idx);
        if (start === -1) { out += text.slice(idx); break; }
        out += text.slice(idx, start);
        var end = text.indexOf('m', start + marker.length);
        if (end === -1) { out += text.slice(start); break; }
        var codes = text.slice(start + marker.length, end).split(';').filter(Boolean);
        if (!codes.length || codes.indexOf('0') !== -1) {
          if (open) { out += '</span>'; open = false; }
        } else {
          if (open) { out += '</span>'; open = false; }
          out += '<span class="' + codes.map(function (c) { return 'ansi-' + c; }).join(' ') + '">';
          open = true;
        }
        idx = end + 1;
      }
      if (open) out += '</span>';
      return out;
    }
    function termAppend(html) {
      var out = document.getElementById('term-out');
      if (!out) return;
      out.insertAdjacentHTML('beforeend', html);
      out.scrollTop = out.scrollHeight;
    }
    function termLine(cmd) {
      var host = (STATE && STATE.panelSettings) ? STATE.panelSettings.hostname : 'node';
      termAppend('<div class="term-cmdline"><span class="term-user">root@' + esc(host) + '</span>:<span class="term-dir">' + esc(termPromptPath()) + '</span>$ ' + esc(cmd) + '</div>');
    }
    function termClear() {
      var out = document.getElementById('term-out');
      if (out) out.innerHTML = '<span class="term-status">Console cleared.</span>';
    }
    function quickTerm(cmd) {
      var input = document.getElementById('term-cmd');
      input.value = cmd;
      document.getElementById('form-terminal').dispatchEvent(new Event('submit'));
    }
    async function termRunCommand(raw) {
      var cmd = String(raw || '').trim();
      if (!cmd) return;
      termLine(cmd);
      TERM_HISTORY.push(cmd);
      if (TERM_HISTORY.length > 120) TERM_HISTORY.shift();
      TERM_HISTORY_INDEX = TERM_HISTORY.length;
      if (cmd === 'clear') { termClear(); return; }
      var cdMatch = cmd.match(/^cd([ ]+(.*))?$/);
      if (cdMatch) {
        var arg = (cdMatch[2] || '~').trim().replace(/^["']|["']$/g, '');
        var target = arg;
        if (arg === '~' || arg === '/') target = '';
        else if (arg.charAt(0) === '/') target = arg.slice(1);
        else target = TERM_CWD ? (TERM_CWD + '/' + arg) : arg;
        var parts = [];
        target.split('/').forEach(function (p) {
          if (!p || p === '.') return;
          if (p === '..') parts.pop();
          else parts.push(p);
        });
        try {
          var b = await api('/api/system/terminal/browse?path=' + encodeURIComponent(parts.join('/')));
          if (b.kind !== 'dir') throw new Error('Not a directory: ' + arg);
          TERM_CWD = b.path;
          termSetCwd();
        } catch (err) {
          termAppend('<pre class="term-result" style="color:#f87171;">cd: ' + esc(err.message) + '</pre>');
        }
        return;
      }
      try {
        var res = await api('/api/system/terminal', { method: 'POST', body: JSON.stringify({ command: cmd, cwd: TERM_CWD }) });
        var separator = String.fromCharCode(10);
        var output = (res.stdout || '') + (res.stderr ? (res.stdout ? separator : '') + res.stderr : '');
        termAppend('<pre class="term-result">' + (output ? termAnsi(output) : '<span class="term-status">(no output)</span>') + '</pre>');
        termAppend('<div class="term-status">exit ' + esc(res.exitCode) + ' · ' + esc(res.durationMs) + 'ms · ' + esc(res.mode) + '</div>');
      } catch (err) {
        termAppend('<pre class="term-result" style="color:#f87171;">' + esc(err.message) + '</pre>');
      }
    }
    document.getElementById('form-terminal').addEventListener('submit', async function (e) {
      e.preventDefault();
      var input = document.getElementById('term-cmd');
      var value = input.value;
      input.value = '';
      await termRunCommand(value);
    });
    document.getElementById('term-cmd').addEventListener('keydown', async function (e) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (TERM_HISTORY_INDEX > 0) TERM_HISTORY_INDEX--;
        e.target.value = TERM_HISTORY[TERM_HISTORY_INDEX] || '';
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (TERM_HISTORY_INDEX < TERM_HISTORY.length - 1) TERM_HISTORY_INDEX++;
        else TERM_HISTORY_INDEX = TERM_HISTORY.length;
        e.target.value = TERM_HISTORY[TERM_HISTORY_INDEX] || '';
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        termClear();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        await termComplete();
      }
    });
    async function termComplete() {
      var input = document.getElementById('term-cmd');
      var value = input.value;
      if (!value.trim()) return;
      var chunks = value.split(/[ ]+/);
      var last = chunks[chunks.length - 1];
      var slash = last.lastIndexOf('/');
      var dirPart = slash >= 0 ? last.slice(0, slash) : '';
      var prefix = (slash >= 0 ? last.slice(slash + 1) : last).toLowerCase();
      var base = dirPart;
      if (base.charAt(0) === '/') base = base.slice(1);
      else base = TERM_CWD ? (TERM_CWD + '/' + base) : base;
      try {
        var r = await api('/api/system/terminal/browse?path=' + encodeURIComponent(base));
        var match = (r.entries || []).find(function (ent) { return ent.name.toLowerCase().indexOf(prefix) === 0; });
        if (!match) return;
        chunks[chunks.length - 1] = (slash >= 0 ? last.slice(0, slash + 1) : '') + match.name + (match.kind === 'dir' ? '/' : '');
        input.value = chunks.join(' ');
      } catch (err) { /* best effort */ }
    }
    termSetCwd();

    let FM_SEARCH_TIMER = 0;
    let FM_DIRTY = false;

    function fmJoin(base, name) {
      return base ? (base.replace(/[/]+$/, '') + '/' + name) : name;
    }
    function fmSize(bytes) {
      if (bytes === null || bytes === undefined || isNaN(bytes)) return '-';
      var n = Number(bytes);
      if (n < 1024) return n + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
      if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
      return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
    }
    function fmDate(iso) {
      return iso ? String(iso).slice(0, 16).replace('T', ' ') : '-';
    }
    function fmIcon(ent) {
      if (ent.kind === 'dir') return 'DIR';
      var n = String(ent.name || '').toLowerCase();
      if (/[.](png|jpe?g|gif|webp|svg|ico)$/.test(n)) return 'IMG';
      if (/[.](zip|tar|gz|tgz|rar|7z)$/.test(n)) return 'ZIP';
      if (/[.](js|ts|mjs|cjs|jsx|tsx|php|py|go|rs|java|rb|sh|conf|ini|ya?ml|json)$/.test(n)) return 'CFG';
      return 'TXT';
    }
    function fmCrumbs() {
      var box = document.getElementById('fm-breadcrumbs');
      if (!box) return;
      var parts = CURRENT_DIR.split('/').filter(Boolean);
      var acc = '';
      var html = '<button type="button" data-fm-crumb="">root</button>';
      parts.forEach(function (p) {
        acc = acc ? acc + '/' + p : p;
        html += '<span class="sep">/</span><button type="button" data-fm-crumb="' + esc(acc) + '">' + esc(p) + '</button>';
      });
      box.innerHTML = html;
    }
    function fmRenderEntries(entries, basePath) {
      var tbody = document.getElementById('fm-tbody');
      var list = (entries || []).slice().sort(function (a, b) {
        if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
        return String(a.name).localeCompare(String(b.name));
      });
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">This folder is empty. Upload a file or create one above.</div></td></tr>';
        return;
      }
      tbody.innerHTML = list.map(function (ent) {
        var p = ent.path || fmJoin(basePath, ent.name);
        var editable = ent.kind === 'file';
        return '<tr>' +
          '<td><div class="fm-name"><span class="fm-icon">' + fmIcon(ent) + '</span>' +
          '<button type="button" class="link" data-fm="open" data-kind="' + esc(ent.kind) + '" data-path="' + esc(p) + '">' + esc(ent.name) + '</button></div></td>' +
          '<td>' + (ent.kind === 'dir' ? '-' : esc(fmSize(ent.size))) + '</td>' +
          '<td class="muted">' + esc(fmDate(ent.updatedAt)) + '</td>' +
          '<td><code>' + esc(ent.mode || '-') + '</code></td>' +
          '<td><div class="fm-actions">' +
          (editable ? '<button class="xs" data-fm="download" data-path="' + esc(p) + '">Download</button>' +
            '<button class="xs" data-fm="edit" data-path="' + esc(p) + '">Edit</button>' : '') +
          '<button class="xs" data-fm="rename" data-path="' + esc(p) + '">Rename</button>' +
          '<button class="xs" data-fm="copy" data-path="' + esc(p) + '">Copy</button>' +
          '<button class="xs" data-fm="chmod" data-path="' + esc(p) + '">Perm</button>' +
          '<button class="xs danger" data-fm="delete" data-path="' + esc(p) + '">Del</button>' +
          '</div></td></tr>';
      }).join('');
    }
    async function loadFiles(relPath) {
      if (typeof relPath === 'string') {
        CURRENT_DIR = relPath.replace(/^[/]+/, '');
      } else {
        CURRENT_DIR = CURRENT_DIR.replace(/^[/]+/, '');
      }
      document.getElementById('fm-crumb').textContent = '/' + CURRENT_DIR;
      fmCrumbs();
      try {
        var res = await api('/api/hosting/files?path=' + encodeURIComponent(CURRENT_DIR));
        if (res.kind === 'file') {
          await fmEdit(res.path);
          return;
        }
        fmRenderEntries(res.entries || [], CURRENT_DIR);
      } catch (err) { toast(err.message, 'danger'); }
    }
    function fmUp() {
      var parts = CURRENT_DIR.split('/').filter(Boolean);
      parts.pop();
      loadFiles(parts.join('/'));
    }
    async function fmMkdir() {
      var n = document.getElementById('fm-new-name').value.trim();
      if (!n) { toast('Enter a folder name first', 'warn'); return; }
      try {
        await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: fmJoin(CURRENT_DIR, n), mkdir: true }) });
        document.getElementById('fm-new-name').value = '';
        toast('Folder created', 'ok');
        await loadFiles(CURRENT_DIR);
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function fmNewFile() {
      var n = document.getElementById('fm-new-name').value.trim();
      if (!n) { toast('Enter a filename first', 'warn'); return; }
      try {
        await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: fmJoin(CURRENT_DIR, n), content: '' }) });
        document.getElementById('fm-new-name').value = '';
        toast('File created', 'ok');
        await loadFiles(CURRENT_DIR);
        await fmEdit(fmJoin(CURRENT_DIR, n));
      } catch (err) { toast(err.message, 'danger'); }
    }
    function fmLanguageForPath(path) {
      var ext = String(path || '').split('.').pop().toLowerCase();
      var map = { js:'javascript', mjs:'javascript', cjs:'javascript', ts:'typescript', jsx:'javascript', tsx:'typescript', json:'json', html:'html', htm:'html', css:'css', scss:'scss', less:'less', md:'markdown', php:'php', py:'python', sh:'shell', bash:'shell', yml:'yaml', yaml:'yaml', xml:'xml', sql:'sql', ini:'ini', conf:'ini', toml:'ini', go:'go', rs:'rust', java:'java', c:'c', cpp:'cpp', h:'cpp', cs:'csharp', rb:'ruby' };
      return map[ext] || 'plaintext';
    }
    async function fmEdit(path) {
      try {
        var res = await api('/api/hosting/files?path=' + encodeURIComponent(path));
        if (res.kind !== 'file') { await loadFiles(path); return; }
        if (res.binary) { toast('Binary file — download it instead of editing', 'warn'); return; }
        if (res.editable === false) { toast('File is too large for the inline editor', 'warn'); return; }
        EDITING_FILE = res.path;
        var ta = document.getElementById('fm-editor');
        ta.value = res.content || '';
        var monacoBox = document.getElementById('monaco-editor');
        var lang = fmLanguageForPath(res.path);
        if (typeof require === 'function') {
          try {
            if (!window.__fmMonacoEditor) {
              require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });
              require(['vs/editor/editor.main'], function () {
                window.__fmMonacoEditor = monaco.editor.create(monacoBox, { value: ta.value, language: lang, theme: 'vs-dark', automaticLayout: true });
                monacoBox.classList.remove('hidden');
                ta.classList.add('hidden');
                window.__fmMonacoEditor.onDidChangeModelContent(function () { FM_DIRTY = true; });
              });
            } else {
              window.__fmMonacoEditor.setValue(ta.value);
              try { monaco.editor.setModelLanguage(window.__fmMonacoEditor.getModel(), lang); } catch (e) {}
              monacoBox.classList.remove('hidden');
              ta.classList.add('hidden');
            }
          } catch (e) { /* fallback to textarea */ }
        }
        document.getElementById('fm-editing-path').textContent = '/' + res.path;
        var metaEl = document.getElementById('fm-editor-meta');
        if (metaEl) metaEl.textContent = (res.size ? fmSize(res.size) : 'UTF-8') + ' · UTF-8';
        document.getElementById('fm-editor-box').classList.remove('hidden');
        fmUpdateGutter();
        FM_DIRTY = false;
        ta.scrollTop = 0;
        ta.focus();
      } catch (err) { toast(err.message, 'danger'); }
    }
    function fmUpdateGutter() {
      var ta = document.getElementById('fm-editor');
      var gutter = document.getElementById('fm-gutter');
      if (!ta || !gutter) return;
      var count = ta.value.split(String.fromCharCode(10)).length;
      var out = '';
      for (var i = 1; i <= count; i++) out += i + String.fromCharCode(10);
      gutter.textContent = out;
      var foot = document.getElementById('fm-editor-foot');
      if (foot) foot.textContent = count + ' lines · Ctrl+S saves · Tab inserts two spaces';
      FM_DIRTY = true;
      fmSyncScroll();
    }
    function fmSyncScroll() {
      var ta = document.getElementById('fm-editor');
      var gutter = document.getElementById('fm-gutter');
      if (ta && gutter) gutter.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
    }
    function fmToggleWrap() {
      var ta = document.getElementById('fm-editor');
      var wrap = document.getElementById('fm-wrap');
      ta.classList.toggle('wrap', wrap.checked);
    }
    function fmCloseEditor() {
      if (FM_DIRTY && !window.confirm('Discard unsaved changes?')) return;
      document.getElementById('fm-editor-box').classList.add('hidden');
      EDITING_FILE = '';
      FM_DIRTY = false;
    }
    async function fmSaveFile() {
      if (!EDITING_FILE) return;
      try {
        var editorContent = window.__fmMonacoEditor ? window.__fmMonacoEditor.getValue() : document.getElementById('fm-editor').value;
        await api('/api/hosting/files/write', { method: 'POST', body: JSON.stringify({ path: EDITING_FILE, content: editorContent }) });
        FM_DIRTY = false;
        toast('Saved /' + EDITING_FILE, 'ok');
        await loadFiles(CURRENT_DIR);
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function fmUpload(input) {
      var file = input.files && input.files[0];
      if (!file) return;
      var target = fmJoin(CURRENT_DIR, file.name);
      try {
        var res = await fetch('/api/hosting/files/upload?path=' + encodeURIComponent(target), {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: file
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok) throw new Error(data.message || 'Upload failed');
        toast('Uploaded ' + file.name, 'ok');
        await loadFiles(CURRENT_DIR);
      } catch (err) { toast(err.message, 'danger'); }
      finally { input.value = ''; }
    }
    function fmRename(rel) {
      openModal('Rename / Move Item',
        '<div class="field"><label>New relative path</label><input id="fm-ren-to" value="' + esc(rel) + '" /></div>' +
        '<div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="secondary" onclick="closeModal()">Cancel</button><button class="primary" id="fm-ren-btn">Rename</button></div>');
      document.getElementById('fm-ren-btn').onclick = async function () {
        try {
          await api('/api/hosting/files/rename', { method: 'POST', body: JSON.stringify({ from: rel, to: document.getElementById('fm-ren-to').value.trim() }) });
          closeModal();
          toast('Renamed', 'ok');
          await loadFiles(CURRENT_DIR);
        } catch (err) { toast(err.message, 'danger'); }
      };
    }
    function fmCopy(rel) {
      openModal('Copy Item',
        '<div class="field"><label>Destination relative path</label><input id="fm-copy-to" value="' + esc(rel + '.copy') + '" /></div>' +
        '<div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="secondary" onclick="closeModal()">Cancel</button><button class="primary" id="fm-copy-btn">Copy</button></div>');
      document.getElementById('fm-copy-btn').onclick = async function () {
        try {
          await api('/api/hosting/files/copy', { method: 'POST', body: JSON.stringify({ from: rel, to: document.getElementById('fm-copy-to').value.trim() }) });
          closeModal();
          toast('Copied', 'ok');
          await loadFiles(CURRENT_DIR);
        } catch (err) { toast(err.message, 'danger'); }
      };
    }
    function fmChmod(rel) {
      openModal('Change Permissions',
        '<div class="field"><label>Octal mode (example 644 or 755)</label><input id="fm-chmod-mode" value="644" /></div>' +
        '<div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="secondary" onclick="closeModal()">Cancel</button><button class="primary" id="fm-chmod-btn">Apply</button></div>');
      document.getElementById('fm-chmod-btn').onclick = async function () {
        try {
          await api('/api/hosting/files/chmod', { method: 'POST', body: JSON.stringify({ path: rel, mode: document.getElementById('fm-chmod-mode').value.trim() }) });
          closeModal();
          toast('Permissions updated', 'ok');
          await loadFiles(CURRENT_DIR);
        } catch (err) { toast(err.message, 'danger'); }
      };
    }
    function fmDelete(rel) {
      confirmDialog('Delete Item', 'Delete ' + rel + '? Directories are removed recursively.', async function () {
        try {
          await api('/api/hosting/files?path=' + encodeURIComponent(rel), { method: 'DELETE' });
          toast('Deleted', 'ok');
          await loadFiles(CURRENT_DIR);
        } catch (err) { toast(err.message, 'danger'); }
      });
    }
    function fmSearch() {
      clearTimeout(FM_SEARCH_TIMER);
      FM_SEARCH_TIMER = setTimeout(async function () {
        var q = document.getElementById('fm-search').value.trim();
        if (!q) { await loadFiles(CURRENT_DIR); return; }
        try {
          var res = await api('/api/hosting/files/search', { method: 'POST', body: JSON.stringify({ path: CURRENT_DIR, query: q }) });
          document.getElementById('fm-crumb').textContent = 'Search "' + q + '" · ' + res.results.length + ' match(es)';
          fmRenderEntries(res.results, '');
        } catch (err) { toast(err.message, 'danger'); }
      }, 320);
    }
    function fmReload() { loadFiles(CURRENT_DIR); }
    var FM_SHOW_HIDDEN = false;
    function fmToggleHidden() { FM_SHOW_HIDDEN = !FM_SHOW_HIDDEN; loadFiles(CURRENT_DIR); }
    async function fmZip() {
      var name = (document.getElementById('fm-new-name').value.trim() || 'archive.zip');
      try {
        await api('/api/hosting/files/zip', { method: 'POST', body: JSON.stringify({ path: CURRENT_DIR, name: name }) });
        toast('Zip created: ' + name, 'ok');
        await loadFiles(CURRENT_DIR);
      } catch (err) { toast(err.message, 'danger'); }
    }
    document.getElementById('fm-tbody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-fm]');
      if (!btn) return;
      var action = btn.getAttribute('data-fm');
      var path = btn.getAttribute('data-path') || '';
      if (action === 'open') {
        if (btn.getAttribute('data-kind') === 'dir') loadFiles(path);
        else fmEdit(path);
      } else if (action === 'download') {
        window.open('/api/hosting/files/download?path=' + encodeURIComponent(path), '_blank');
      } else if (action === 'edit') fmEdit(path);
      else if (action === 'rename') fmRename(path);
      else if (action === 'copy') fmCopy(path);
      else if (action === 'chmod') fmChmod(path);
      else if (action === 'delete') fmDelete(path);
    });
    document.getElementById('fm-breadcrumbs').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-fm-crumb]');
      if (btn) loadFiles(btn.getAttribute('data-fm-crumb'));
    });
    document.getElementById('fm-editor').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        fmSaveFile();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        var ta = e.target;
        var start = ta.selectionStart;
        var end = ta.selectionEnd;
        ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = start + 2;
        fmUpdateGutter();
      }
    });


    document.getElementById('form-add-cron').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/hosting/cron', { method: 'POST', body: JSON.stringify({ name: document.getElementById('cron-name').value, schedule: document.getElementById('cron-sched').value, command: document.getElementById('cron-cmd').value }) });
      await loadAll();
    });
    async function runCron(id) { const r = await api('/api/hosting/cron/' + encodeURIComponent(id) + '/run', { method: 'POST' }); toast('Cron finished: ' + r.lastStatus, 'ok'); await loadAll(); }
    async function deleteCron(id) { await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function editCron(id) {
      const job = (STATE.cronJobs || []).find((c) => c.id === id);
      if (!job) return;
      const name = prompt('Cron name:', job.name);
      if (name === null) return;
      const schedule = prompt('Schedule:', job.schedule);
      if (schedule === null) return;
      const command = prompt('Command:', job.command);
      if (command === null) return;
      await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ name: name.trim(), schedule: schedule.trim(), command: command.trim() }) });
      toast('Cron updated', 'ok');
      await loadAll();
    }
    async function toggleCron(id, enabled) {
      await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ enabled: Boolean(enabled) }) });
      toast(enabled ? 'Cron enabled' : 'Cron disabled', 'ok');
      await loadAll();
    }
    function viewDbConn(id) {
      const db = (STATE.databases || []).find((d) => d.id === id);
      if (!db) return;
      openModal('Database Connection', '<pre>' + esc(JSON.stringify({ host: db.host, port: db.port, database: db.name, username: db.username, engine: db.engine }, null, 2)) + '</pre>');
    }
    async function deleteDb(id) { if (!confirm('Delete this database?')) return; await api('/api/hosting/databases/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function dbRotate(id) { if (!confirm('Rotate this database password?')) return; try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ rotatePassword: true }) }); toast('New password: ' + (r.generatedPassword || '(rotated)')); await loadAll(); } catch (e) { toast(e.message, 'danger'); } }
    async function dbImport(id) { const sql = prompt('Paste SQL to import:'); if (!sql) return; try { const b64 = btoa(unescape(encodeURIComponent(sql))); await api('/api/hosting/databases/' + encodeURIComponent(id) + '/import', { method: 'POST', body: JSON.stringify({ sqlBase64: b64 }) }); toast('SQL imported', 'ok'); await loadAll(); } catch (e) { toast(e.message, 'danger'); } }
    async function dbExport(id) { try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/export'); if (r.sqlBase64) { const blob = new Blob([decodeURIComponent(escape(atob(r.sqlBase64)))], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.filename || 'db.sql'; a.click(); } else { toast('Export unavailable', 'warn'); } } catch (e) { toast(e.message, 'danger'); } }
    async function dbPma(id) { try { const r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/phpmyadmin'); window.open(r.url, '_blank'); } catch (e) { toast(e.message, 'danger'); } }
    async function dbQuery(id) {
      const sql = prompt('SQL to execute:');
      if (!sql) return;
      try {
        const r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/query', { method: 'POST', body: JSON.stringify({ sql: sql }) });
        openModal('Query Result', '<pre>' + esc(r.output || r.stderr || 'OK') + '</pre>');
      } catch (e) { toast(e.message, 'danger'); }
    }

    document.getElementById('form-add-fw').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/security/firewall', { method: 'POST', body: JSON.stringify({ port: document.getElementById('fw-port').value, protocol: document.getElementById('fw-proto').value, action: document.getElementById('fw-action').value, source: document.getElementById('fw-src').value }) });
      await loadAll();
    });
    async function deleteFw(id) { await api('/api/security/firewall/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }

    document.getElementById('form-add-bkp').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/backups', { method: 'POST', body: JSON.stringify({ scope: document.getElementById('bkp-scope').value, label: document.getElementById('bkp-label').value }) });
      toast('Verified backup archive created', 'ok');
      await loadAll();
    });
    function downloadBkp(id) { window.open('/api/backups/' + encodeURIComponent(id) + '/download', '_blank'); }
    function restoreBkp(id) {
      confirmDialog('Restore Snapshot', 'Restore panel state from this verified SHA-256 backup snapshot?', async () => {
        await api('/api/backups/' + encodeURIComponent(id) + '/restore', { method: 'POST' });
        toast('Snapshot restored & verified', 'ok');
        await loadAll();
      });
    }
    async function deleteBkp(id) { await api('/api/backups/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    function exportState() { window.open('/api/export', '_blank'); }

    // BUSINESS / WHMCS / RESELLER HANDLERS
    function switchBillingSub(sub, btn) {
      document.querySelectorAll('#billing-subtabs button').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      ['plans', 'clients', 'orders', 'tickets', 'kb'].forEach((k) => {
        const el = document.getElementById('bsub-' + k);
        if (el) el.classList.toggle('hidden', k !== sub);
      });
    }
    if (IS_BUSINESS) {
      document.getElementById('form-add-plan').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/billing/plans', { method: 'POST', body: JSON.stringify({ name: document.getElementById('plan-name').value, priceMonthly: Number(document.getElementById('plan-price').value), maxSites: Number(document.getElementById('plan-sites').value), maxDatabases: Number(document.getElementById('plan-dbs').value) }) });
        await loadAll();
      });
      document.getElementById('form-add-promo').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/billing/promos', { method: 'POST', body: JSON.stringify({ code: document.getElementById('prm-code').value, discountPct: Number(document.getElementById('prm-pct').value), maxUses: Number(document.getElementById('prm-max').value) }) });
        await loadAll();
      });
      document.getElementById('form-add-tenant').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('/api/billing/tenants', { method: 'POST', body: JSON.stringify({ name: document.getElementById('ten-name').value, email: document.getElementById('ten-email').value, username: document.getElementById('ten-user').value, password: document.getElementById('ten-pass').value, planId: document.getElementById('ten-plan').value }) });
          toast('Tenant created', 'ok');
          await loadAll();
        } catch (err) { toast(err.message, 'danger'); }
      });
      document.getElementById('form-add-order').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/billing/orders', { method: 'POST', body: JSON.stringify({ tenantId: document.getElementById('ord-tenant').value, planId: document.getElementById('ord-plan').value, domain: document.getElementById('ord-domain').value, promoCode: document.getElementById('ord-promo').value }) });
        toast('Order & invoice generated', 'ok');
        await loadAll();
      });
      document.getElementById('form-add-ticket').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/billing/tickets', { method: 'POST', body: JSON.stringify({ tenantId: document.getElementById('tkt-tenant').value, subject: document.getElementById('tkt-subject').value, message: document.getElementById('tkt-msg').value }) });
        await loadAll();
      });
      document.getElementById('form-add-kb').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/kb', { method: 'POST', body: JSON.stringify({ title: document.getElementById('kb-title').value, category: document.getElementById('kb-cat').value, content: document.getElementById('kb-content').value }) });
        document.getElementById('kb-title').value = '';
        document.getElementById('kb-content').value = '';
        await loadAll();
      });
      document.getElementById('form-add-ann').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api('/api/announcements', { method: 'POST', body: JSON.stringify({ title: document.getElementById('ann-title').value, level: document.getElementById('ann-level').value, body: document.getElementById('ann-body').value }) });
        document.getElementById('ann-title').value = '';
        document.getElementById('ann-body').value = '';
        await loadAll();
      });
      document.getElementById('form-add-reseller').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('/api/resellers', { method: 'POST', body: JSON.stringify({
            name: document.getElementById('res-name').value,
            brandName: document.getElementById('res-brand').value,
            email: document.getElementById('res-email').value,
            username: document.getElementById('res-user').value,
            password: document.getElementById('res-pass').value,
            maxClients: Number(document.getElementById('res-maxc').value),
            maxSites: Number(document.getElementById('res-maxs').value),
            commissionPct: Number(document.getElementById('res-comm').value)
          }) });
          toast('Reseller partner created', 'ok');
          await loadAll();
        } catch (err) { toast(err.message, 'danger'); }
      });
    }
    async function deletePlan(id) { await api('/api/billing/plans/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function deletePromo(id) { await api('/api/billing/promos/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function deleteKb(id) { await api('/api/kb/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function deleteAnn(id) { await api('/api/announcements/' + encodeURIComponent(id), { method: 'DELETE' }); await loadAll(); }
    async function toggleTenant(id, action) { await api('/api/billing/tenants/' + encodeURIComponent(id) + '/' + action, { method: 'POST' }); await loadAll(); }
    async function toggleReseller(id, action) { await api('/api/resellers/' + encodeURIComponent(id) + '/' + action, { method: 'POST' }); await loadAll(); }
    function addTenantFunds(id) {
      openModal('Add Wallet Credit', '<input id="fund-amt" type="number" value="25" /><div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="primary" onclick="doAddFunds(\\'' + esc(id) + '\\')">Add Credit</button></div>');
    }
    async function doAddFunds(id) {
      await api('/api/billing/tenants/' + encodeURIComponent(id) + '/add-funds', { method: 'POST', body: JSON.stringify({ amount: Number(document.getElementById('fund-amt').value) }) });
      closeModal();
      toast('Wallet credit added', 'ok');
      await loadAll();
    }
    async function recalcDiskUsage() { await api('/api/billing/recalc-usage', { method: 'POST' }); toast('Disk quotas recalculated', 'ok'); await loadAll(); }
    function viewReceipt(id) { window.open('/api/billing/invoices/' + encodeURIComponent(id) + '/receipt', '_blank'); }
    async function payInvoice(id) {
      const r = await api('/api/billing/invoices/' + encodeURIComponent(id) + '/pay', { method: 'POST', body: JSON.stringify({ paymentMethod: 'manual-admin' }) });
      toast(r.provisionedSite ? ('Paid & provisioned ' + r.provisionedSite.domain) : 'Invoice paid', 'ok');
      await loadAll();
    }
    async function runLifecycle() { const r = await api('/api/billing/run-lifecycle', { method: 'POST' }); toast('Lifecycle checked: suspended ' + (r.suspended || 0)); await loadAll(); }
    function openTicketModal(id) {
      const t = STATE.tickets.find((x) => x.id === id);
      if (!t) return;
      const thread = t.messages.map((m) => '<div class="card" style="margin-bottom:8px;"><strong>' + esc(m.sender) + ' (' + esc(m.role) + ')</strong><div class="muted">' + esc(m.createdAt) + '</div><div>' + esc(m.body) + '</div></div>').join('');
      openModal('Ticket: ' + t.subject, thread + '<div class="grid" style="gap:8px;margin-top:10px;"><textarea id="tkt-reply-text" rows="3" placeholder="Reply message..."></textarea><select id="tkt-reply-status"><option value="answered">Answered</option><option value="closed">Closed</option></select><button class="primary" onclick="sendTicketReply(\\'' + esc(t.id) + '\\')">Send Reply</button></div>');
    }
    async function sendTicketReply(id) {
      await api('/api/billing/tickets/' + encodeURIComponent(id) + '/reply', { method: 'POST', body: JSON.stringify({ message: document.getElementById('tkt-reply-text').value, status: document.getElementById('tkt-reply-status').value }) });
      closeModal();
      await loadAll();
    }

    // PLUGINS & PORTAL
    async function syncPlugins() {
      const r = await api('/api/plugins/sync', { method: 'POST' });
      toast(r.ok ? ('Plugins synced: +' + r.added + ' new, ' + r.updated + ' updated') : 'Synced local catalog', 'ok');
      await loadAll();
    }
    async function pluginAct(slug, action) {
      try {
        const res = await api('/api/plugins/' + encodeURIComponent(slug) + '/' + action, { method: 'POST' });
        const src = res.download ? (' [' + res.download.source + ']') : '';
        toast('Plugin ' + slug + ': ' + action + src, 'ok');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    }
    function openInstallRemotePluginModal() {
      openModal('Install Plugin from Portal API or URL',
        '<div class="grid" style="gap:10px;">' +
        '<div class="field"><label>Plugin Slug (Portal Catalog)</label><input id="rmp-slug" placeholder="e.g. waf-shield-pro" /></div>' +
        '<div class="field"><label>Display Name (Optional)</label><input id="rmp-name" placeholder="Custom Plugin Name" /></div>' +
        '<div class="field"><label>Direct Download / Manifest URL (Optional)</label><input id="rmp-url" placeholder="https://..." /></div>' +
        '<button class="primary" onclick="doInstallRemotePlugin()">Download &amp; Install Plugin</button></div>'
      );
    }
    async function doInstallRemotePlugin() {
      try {
        const r = await api('/api/plugins/install-remote', {
          method: 'POST',
          body: JSON.stringify({
            slug: document.getElementById('rmp-slug').value,
            name: document.getElementById('rmp-name').value,
            downloadUrl: document.getElementById('rmp-url').value
          })
        });
        closeModal();
        toast('Installed ' + r.slug + ' (' + (r.download ? r.download.source : 'ok') + ')', 'ok');
        await loadAll();
      } catch (e) { toast(e.message, 'danger'); }
    }
    function openPluginConfigModal(slug) {
      const p = STATE.plugins.find((x) => x.slug === slug);
      if (!p) return;
      openModal('Configure Plugin — ' + p.name,
        '<p class="muted">Edit JSON configuration for <code>' + esc(p.slug) + '</code>:</p>' +
        '<textarea id="plg-cfg-ta" rows="8" class="mono">' + esc(JSON.stringify(p.config || {}, null, 2)) + '</textarea>' +
        '<div class="row" style="margin-top:10px;justify-content:flex-end;"><button class="primary" onclick="savePluginConfig(\\'' + esc(slug) + '\\')">Save Config</button></div>'
      );
    }
    async function savePluginConfig(slug) {
      try {
        const cfg = JSON.parse(document.getElementById('plg-cfg-ta').value || '{}');
        await api('/api/plugins/' + encodeURIComponent(slug) + '/config', { method: 'POST', body: JSON.stringify({ config: cfg }) });
        closeModal();
        toast('Plugin configuration saved', 'ok');
        await loadAll();
      } catch (e) { toast(e.message, 'danger'); }
    }
    function openPluginRunModal(slug) {
      if (slug === 'fail2ban-shield') {
        openModal('Fail2Ban Intrusion Guard',
          '<div class="grid" style="gap:10px;">' +
          '<div class="field"><label>IP Address (Ban / Unban, leave blank for jail status)</label><input id="f2b-ip" placeholder="198.51.100.25" /></div>' +
          '<div class="row"><button class="danger" onclick="execPlugin(\\'' + esc(slug) + '\\', {action:\\'ban\\', ip:document.getElementById(\\'f2b-ip\\').value})">Ban IP</button>' +
          '<button class="success" onclick="execPlugin(\\'' + esc(slug) + '\\', {action:\\'unban\\', ip:document.getElementById(\\'f2b-ip\\').value})">Unban IP</button>' +
          '<button class="secondary" onclick="execPlugin(\\'' + esc(slug) + '\\', {})">Inspect Jails</button></div></div>'
        );
        return;
      }
      if (slug === 'nginx-waf' || slug === 'waf-shield-pro') {
        openModal('Nginx WAF & Rate Shield',
          '<div class="grid" style="gap:10px;">' +
          '<div class="field"><label>Rate Limit (Requests / Second)</label><input id="waf-rps" type="number" value="60" /></div>' +
          '<button class="primary" onclick="execPlugin(\\'' + esc(slug) + '\\', {rateLimitRps:Number(document.getElementById(\\'waf-rps\\').value)})">Apply WAF Rules</button></div>'
        );
        return;
      }
      execPlugin(slug, {});
    }
    async function execPlugin(slug, payload = {}) {
      try {
        const res = await api('/api/plugins/' + encodeURIComponent(slug) + '/execute', { method: 'POST', body: JSON.stringify(payload) });
        openModal('Plugin Execution — ' + slug, '<pre>' + esc(JSON.stringify(res, null, 2)) + '</pre>');
        await loadAll();
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function viewPluginArtifact(slug) {
      const res = await api('/api/plugins/' + encodeURIComponent(slug) + '/artifact');
      openModal('Plugin Manifest — ' + slug, '<p class="muted">Path: <code>' + esc(res.manifestPath) + '</code></p><pre>' + esc(JSON.stringify(res.manifest, null, 2)) + '</pre>');
    }

    document.getElementById('form-portal-cfg').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/portal/config', { method: 'PATCH', body: JSON.stringify({ apiUrl: document.getElementById('ptl-url').value, apiKey: document.getElementById('ptl-key').value, licenseCode: document.getElementById('ptl-lic').value }) });
      toast('Portal config saved', 'ok');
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
    async function activateLicense() {
      const r = await api('/api/portal/license/activate', { method: 'POST', body: JSON.stringify({ licenseCode: document.getElementById('ptl-lic').value }) });
      document.getElementById('ptl-result').textContent = JSON.stringify(r, null, 2);
      toast(r.ok ? 'License activated' : 'Activation response received');
      await loadAll();
    }
    async function requestActivation() { const r = await api('/api/portal/license/request', { method: 'POST', body: JSON.stringify({ message: document.getElementById('ptl-req-msg').value }) }); document.getElementById('ptl-result').textContent = JSON.stringify(r, null, 2); }
    async function sendHeartbeat() { const r = await api('/api/portal/heartbeat', { method: 'POST' }); const out = document.getElementById('ptl-result'); if (out) out.textContent = JSON.stringify(r, null, 2); toast(r.ok ? 'Heartbeat sent' : 'Heartbeat failed'); await loadAll(); }
    async function checkPanelUpdate() { const r = await api('/api/portal/check-update', { method: 'POST' }); openModal('Panel Update Check', '<pre>' + esc(JSON.stringify(r, null, 2)) + '</pre>'); }

    document.getElementById('form-panel-settings').addEventListener('submit', async (e) => {
      e.preventDefault();
      const prevMode = STATE?.panelSettings?.panelMode;
      const nextMode = document.getElementById('set-mode').value;
      await api('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          panelName: document.getElementById('set-panel-name').value,
          hostname: document.getElementById('set-node-name').value,
          panelMode: nextMode,
          execMode: document.getElementById('set-exec').value,
          defaultWebServer: document.getElementById('set-ws').value,
          defaultPhpVersion: document.getElementById('set-php').value,
          wafEnabled: document.getElementById('set-waf').checked,
          fail2banEnabled: document.getElementById('set-f2b').checked,
          autoSyncCatalog: document.getElementById('set-autosync').checked,
          autoAddNewVersions: document.getElementById('set-autoadd').checked,
          autoUpdatePlugins: document.getElementById('set-autoplg').checked,
          ...(document.getElementById('set-clireg') ? { allowClientRegistration: document.getElementById('set-clireg').checked } : {})
        })
      });
      toast('Panel settings updated', 'ok');
      if (prevMode !== nextMode) {
        window.location.reload();
        return;
      }
      await loadAll();
    });

    loadAll().then(loadSystemInspect).catch((e) => toast(e.message, 'danger'));
    setInterval(function () { refreshLiveTelemetry(); }, 5000);
  </script>
</body>
</html>`
}
