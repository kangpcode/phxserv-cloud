import type { CloudState } from '../types'
import { CLOUD_FAVICON, CLOUD_LOGO_SVG } from './logo'
import { CLIENT_COMMON_JS, escapeHtml, SHARED_STYLES } from './shared'

export function renderCloudLoginPage(state: CloudState): string {
  const panelTitle = state.panelSettings.panelName || 'PhoeniXServ Cloud'
  const version = state.panelSettings.panelVersion || '1.2.0'
  const isBusiness = state.panelSettings.panelMode !== 'individual'
  const allowReg = isBusiness && state.panelSettings.allowClientRegistration !== false

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(panelTitle)} — Sign In</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>
    ${SHARED_STYLES}
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background:
        radial-gradient(circle at 15% 15%, rgba(56,189,248,0.16), transparent 42%),
        radial-gradient(circle at 85% 12%, rgba(99,102,241,0.18), transparent 45%),
        radial-gradient(circle at 50% 90%, rgba(16,185,129,0.08), transparent 45%),
        var(--bg);
    }
    .auth-shell {
      width: 100%;
      max-width: 920px;
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      background: var(--bg-card);
      border: 1px solid var(--border-strong);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);
    }
    .auth-hero {
      padding: 32px;
      background: linear-gradient(155deg, rgba(14,22,41,0.96), rgba(19,30,54,0.85));
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
    }
    .auth-form-pane { padding: 32px; display: flex; flex-direction: column; justify-content: center; }
    .feature-list { display: grid; gap: 10px; margin-top: 14px; }
    .feature-item {
      display: flex; align-items: flex-start; gap: 10px;
      padding: 10px 12px; border-radius: 10px;
      background: rgba(8,13,26,0.55); border: 1px solid var(--border);
    }
    .pw-wrap { position: relative; }
    .pw-toggle {
      position: absolute; right: 6px; top: 4px; height: 26px; padding: 0 8px; font-size: 11px;
      background: #141f38; border-color: var(--border);
    }
    @media (max-width: 820px) {
      .auth-shell { grid-template-columns: 1fr; }
      .auth-hero { border-right: 0; border-bottom: 1px solid var(--border); padding: 24px; }
      .auth-form-pane { padding: 24px; }
    }
  </style>
</head>
<body>
  <div class="auth-shell">
    <div class="auth-hero">
      <div>
        <div class="row between" style="margin-bottom:20px;">
          <div class="row">
            <span class="brand-logo">${CLOUD_LOGO_SVG}</span>
            <div>
              <div style="font-weight:700;font-size:17px;">${escapeHtml(panelTitle)}</div>
              <div class="muted">v${escapeHtml(version)} · ${escapeHtml(state.panelSettings.hostname)}</div>
            </div>
          </div>
          <span class="pill ${isBusiness ? 'pro' : 'info'}">${isBusiness ? 'Business Suite' : 'Individual Server'}</span>
        </div>

        <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25;">
          ${isBusiness ? 'Unified Cloud Hosting, WHMCS Billing & Reseller Console' : 'Dedicated Self-Hosted Server Control Panel'}
        </h1>
        <p class="muted" style="font-size:13px;margin:0;">
          ${isBusiness
            ? 'Kelola server, website, SSL, DNS, database, client portal, reseller partner, serta plugin terintegrasi PhoeniXServ Portal dalam satu panel presisi.'
            : 'Fokus penuh pada manajemen server pribadi Anda: website, SSL, DNS, database, Docker, firewall, backup, dan plugin Portal tanpa fitur penjualan atau WHMCS.'}
        </p>

        <div class="feature-list">
          <div class="feature-item">
            <span class="pill ok">Live</span>
            <div>
              <div style="font-weight:600;font-size:12.5px;">Web Stack, Auto-SSL & Runtime Orchestrator</div>
              <div class="muted">Nginx, Caddy, Apache, PHP-FPM, Node.js, Python, MySQL, PostgreSQL, Redis</div>
            </div>
          </div>
          <div class="feature-item">
            <span class="pill info">API</span>
            <div>
              <div style="font-weight:600;font-size:12.5px;">Portal Auto-Sync & Plugin Ecosystem</div>
              <div class="muted">Terhubung ke <code>${escapeHtml(state.portal.apiUrl)}</code> untuk katalog & lisensi</div>
            </div>
          </div>
          ${isBusiness ? `
          <div class="feature-item">
            <span class="pill pro">WHMCS</span>
            <div>
              <div style="font-weight:600;font-size:12.5px;">Client Area, Reseller Hub & Auto-Provisioning</div>
              <div class="muted">Invoice otomatis, promo code, wallet, white-label reseller, dan sistem tiket</div>
            </div>
          </div>` : ''}
        </div>
      </div>

      <div class="row between" style="border-top:1px solid var(--border);padding-top:14px;">
        <div class="row">
          <span class="pill ok" id="health-dot">Node Online</span>
          <a href="/status" class="muted">System Status &amp; KB</a>
        </div>
        <span class="muted">Secure HMAC Session</span>
      </div>
    </div>

    <div class="auth-form-pane">
      <div class="subtabs ${allowReg ? '' : 'hidden'}" id="auth-mode-tabs">
        <button type="button" class="active" onclick="switchAuthPane('login', this)">Sign In</button>
        <button type="button" onclick="switchAuthPane('register', this)">Create Client Account</button>
      </div>

      <div id="pane-login">
        <h2 style="margin:0 0 4px;font-size:19px;">Sign in to your workspace</h2>
        <p class="muted" style="margin:0 0 18px;">
          ${isBusiness ? 'Supports Root Admin, Reseller Partner, and Client Area accounts.' : 'Sign in with your Root Server Administrator credentials.'}
        </p>

        <form id="login-form" class="grid" style="gap: 14px;">
          <div class="field">
            <label for="username">Username</label>
            <input id="username" name="username" autocomplete="username" placeholder="${isBusiness ? 'e.g. rootadmin, reseller1, client1' : 'e.g. rootadmin'}" required />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <div class="pw-wrap">
              <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter password" required style="padding-right:62px;" />
              <button type="button" class="pw-toggle" onclick="togglePw('password', this)">Show</button>
            </div>
          </div>
          <div id="login-error" class="pill danger hidden" style="padding:8px 12px;border-radius:8px;"></div>
          <button type="submit" class="primary" id="login-btn" style="height:38px;width:100%;">Sign In to Cloud Panel</button>
        </form>
      </div>

      ${allowReg ? `
      <div id="pane-register" class="hidden">
        <h2 style="margin:0 0 4px;font-size:19px;">Register Client Account</h2>
        <p class="muted" style="margin:0 0 16px;">Akses langsung ke Client Area untuk order hosting, domain &amp; DNS.</p>
        <form id="register-form" class="grid" style="gap: 11px;">
          <div class="field"><label>Full Name</label><input id="reg-name" placeholder="Budi Santoso" required /></div>
          <div class="field"><label>Email</label><input id="reg-email" type="email" placeholder="budi@example.com" required /></div>
          <div class="form-grid">
            <div class="field"><label>Username</label><input id="reg-user" placeholder="budidev" required /></div>
            <div class="field"><label>Password</label><input id="reg-pass" type="password" placeholder="Min 6 chars" required /></div>
          </div>
          <div class="field"><label>Company (Optional)</label><input id="reg-company" placeholder="Studio Digital" /></div>
          <div id="reg-error" class="pill danger hidden" style="padding:8px 12px;border-radius:8px;"></div>
          <button type="submit" class="primary" id="reg-btn" style="height:38px;width:100%;">Create Client Account</button>
        </form>
      </div>` : ''}
    </div>
  </div>

  <script>
    function togglePw(id, btn) {
      const el = document.getElementById(id);
      const next = el.type === 'password' ? 'text' : 'password';
      el.type = next;
      btn.textContent = next === 'text' ? 'Hide' : 'Show';
    }
    function switchAuthPane(mode, btn) {
      document.querySelectorAll('#auth-mode-tabs button').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      document.getElementById('pane-login').classList.toggle('hidden', mode !== 'login');
      const reg = document.getElementById('pane-register');
      if (reg) reg.classList.toggle('hidden', mode !== 'register');
    }
    fetch('/health').then(r => r.json()).then(d => {
      const dot = document.getElementById('health-dot');
      if (dot && d.ok) dot.textContent = 'Node Online · ' + (d.modules ? d.modules.length : 0) + ' modules';
    }).catch(() => {});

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

    const regForm = document.getElementById('register-form');
    if (regForm) {
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rErr = document.getElementById('reg-error');
        const rBtn = document.getElementById('reg-btn');
        rErr.classList.add('hidden');
        rBtn.disabled = true;
        try {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: document.getElementById('reg-name').value.trim(),
              email: document.getElementById('reg-email').value.trim(),
              username: document.getElementById('reg-user').value.trim(),
              password: document.getElementById('reg-pass').value,
              company: document.getElementById('reg-company').value.trim()
            })
          });
          const data = await res.json();
          if (!res.ok) {
            rErr.textContent = data.message || 'Registration failed';
            rErr.classList.remove('hidden');
            return;
          }
          window.location.href = data.redirectTo || '/client';
        } catch {
          rErr.textContent = 'Network error during registration';
          rErr.classList.remove('hidden');
        } finally {
          rBtn.disabled = false;
        }
      });
    }
  </script>
</body>
</html>`
}

export function renderSetupWizardPage(state: CloudState, isAdmin: boolean): string {
  const mode = state.panelSettings.panelMode
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(state.panelSettings.panelName)} — Installation &amp; Edition Setup</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>
    ${SHARED_STYLES}
    body {
      min-height: 100vh; padding: 32px 18px;
      background: radial-gradient(circle at 20% 15%, rgba(56,189,248,0.14), transparent 45%), var(--bg);
    }
    .setup-wrap { max-width: 920px; margin: 0 auto; }
    .mode-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 18px; }
    .mode-card {
      cursor: pointer; border: 2px solid var(--border); border-radius: 14px; padding: 18px;
      background: var(--bg-card); transition: border-color 0.15s, background 0.15s;
    }
    .mode-card:hover { border-color: var(--border-strong); }
    .mode-card.selected { border-color: var(--accent); background: rgba(56,189,248,0.08); }
  </style>
</head>
<body>
  <div class="setup-wrap">
    <div class="row between" style="margin-bottom:18px;">
      <div class="row">
        <span class="brand-logo">${CLOUD_LOGO_SVG}</span>
        <div>
          <h2 style="margin:0;">PhoeniXServ Cloud — Edition &amp; Server Setup</h2>
          <div class="muted">Pilih arsitektur panel sesuai kebutuhan deployment Anda</div>
        </div>
      </div>
      ${isAdmin ? '<a href="/admin"><button class="secondary sm">Back to Admin</button></a>' : '<a href="/login"><button class="secondary sm">Sign In</button></a>'}
    </div>

    <div class="mode-grid">
      <div class="mode-card ${mode === 'individual' ? 'selected' : ''}" id="card-individual" onclick="selectMode('individual')">
        <div class="row between" style="margin-bottom:8px;">
          <strong style="font-size:16px;">Individual (Self-Hosted Server)</strong>
          <span class="pill info">Personal</span>
        </div>
        <p class="muted" style="margin:0 0 10px;">
          Panel hosting murni untuk mengelola server sendiri tanpa fitur penjualan, pembayaran, client area, atau WHMCS.
        </p>
        <ul class="muted" style="margin:0;padding-left:18px;">
          <li>Websites, Virtual Hosts, Auto-SSL, 1-Click Apps</li>
          <li>DNS Zones, Email Mailboxes, Databases, FTP, Files, Cron</li>
          <li>Docker, Web Console, Firewall &amp; Backup Snapshots</li>
          <li>Plugin Store &amp; Auto-Sync PhoeniXServ Portal</li>
          <li><strong>Tanpa</strong> WHMCS, Invoice, Reseller &amp; Billing</li>
        </ul>
      </div>

      <div class="mode-card ${mode === 'business' ? 'selected' : ''}" id="card-business" onclick="selectMode('business')">
        <div class="row between" style="margin-bottom:8px;">
          <strong style="font-size:16px;">Business (Full WHMCS + Reseller)</strong>
          <span class="pill pro">Complete</span>
        </div>
        <p class="muted" style="margin:0 0 10px;">
          Platform bisnis cloud hosting lengkap untuk menjual layanan, mengelola klien, dan partner reseller secara otomatis.
        </p>
        <ul class="muted" style="margin:0;padding-left:18px;">
          <li>Semua fitur manajemen server &amp; runtime dari Individual</li>
          <li>WHMCS Billing: Plans, Promo Codes, Orders, Invoices, Wallet</li>
          <li>Dedicated Client Area (<code>/client</code>) + Auto-Provisioning</li>
          <li>Reseller Partner Panel (<code>/reseller</code>) + White-Label</li>
          <li>Support Tickets, Knowledge Base &amp; Announcements</li>
        </ul>
      </div>
    </div>

    <div class="card">
      <h3>Server &amp; Portal Configuration</h3>
      <form id="setup-form" class="grid" style="gap:12px;">
        <input type="hidden" id="setup-mode" value="${escapeHtml(mode)}" />
        <div class="form-grid">
          <div class="field"><label>Panel Title</label><input id="setup-name" value="${escapeHtml(state.panelSettings.panelName)}" required /></div>
          <div class="field"><label>Server Hostname</label><input id="setup-host" value="${escapeHtml(state.panelSettings.hostname)}" required /></div>
          <div class="field"><label>Execution Mode</label><select id="setup-exec"><option value="dry-run" ${state.panelSettings.execMode === 'dry-run' ? 'selected' : ''}>Dry Run (Sandbox Safe)</option><option value="systemd" ${state.panelSettings.execMode === 'systemd' ? 'selected' : ''}>Systemd (Live Linux Host)</option></select></div>
        </div>
        <div class="form-grid">
          <div class="field"><label>Default Web Server</label><select id="setup-ws"><option value="nginx" ${state.panelSettings.defaultWebServer === 'nginx' ? 'selected' : ''}>Nginx</option><option value="caddy" ${state.panelSettings.defaultWebServer === 'caddy' ? 'selected' : ''}>Caddy</option><option value="apache" ${state.panelSettings.defaultWebServer === 'apache' ? 'selected' : ''}>Apache</option></select></div>
          <div class="field"><label>Default PHP Version</label><input id="setup-php" value="${escapeHtml(state.panelSettings.defaultPhpVersion)}" /></div>
          <div class="field"><label>Portal API URL</label><input id="setup-portal" value="${escapeHtml(state.portal.apiUrl)}" /></div>
        </div>
        <div class="form-grid">
          <div class="field"><label>Portal API Key (Optional)</label><input id="setup-key" value="${escapeHtml(state.portal.apiKey)}" placeholder="phx_..." /></div>
          <div class="field"><label>Cloud License Code (Optional)</label><input id="setup-lic" value="${escapeHtml(state.portal.licenseCode)}" placeholder="PHX-CLOUD-..." /></div>
        </div>
        <div class="row between" style="margin-top:6px;">
          <span class="muted">Mode dapat diubah kapan saja melalui <strong>Admin &rarr; Portal &amp; Settings</strong>.</span>
          <button type="submit" class="primary" id="setup-submit">Apply Configuration &amp; Launch</button>
        </div>
      </form>
    </div>
  </div>
  <div class="modal-backdrop" id="modal-backdrop"><div class="modal"><div class="row between"><h3 id="modal-title"></h3><button class="sm" onclick="closeModal()">Close</button></div><div id="modal-body"></div></div></div>
  <script>
    ${CLIENT_COMMON_JS}
    function selectMode(m) {
      document.getElementById('setup-mode').value = m;
      document.getElementById('card-individual').classList.toggle('selected', m === 'individual');
      document.getElementById('card-business').classList.toggle('selected', m === 'business');
    }
    document.getElementById('setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('setup-submit');
      btn.disabled = true;
      try {
        const res = await api('/api/setup/apply', {
          method: 'POST',
          body: JSON.stringify({
            panelMode: document.getElementById('setup-mode').value,
            panelName: document.getElementById('setup-name').value,
            hostname: document.getElementById('setup-host').value,
            execMode: document.getElementById('setup-exec').value,
            defaultWebServer: document.getElementById('setup-ws').value,
            defaultPhpVersion: document.getElementById('setup-php').value,
            portalApiUrl: document.getElementById('setup-portal').value,
            portalApiKey: document.getElementById('setup-key').value,
            licenseCode: document.getElementById('setup-lic').value
          })
        });
        toast('Configuration applied (' + res.panelSettings.panelMode + ')', 'ok');
        window.location.href = res.redirectTo || '/';
      } catch (err) {
        toast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  </script>
</body>
</html>`
}

export function renderStatusPage(state: CloudState): string {
  const running = state.services.filter((s) => s.status === 'running').length
  const total = state.services.length
  const kbs = state.kbArticles.filter((k) => k.published)
  const anns = state.announcements.filter((a) => a.published)

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(state.panelSettings.panelName)} — System Status &amp; Knowledge Base</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>
    ${SHARED_STYLES}
    body { padding: 28px 18px; background: var(--bg); }
    .wrap { max-width: 1020px; margin: 0 auto; display: grid; gap: 16px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="row between">
      <div class="row">
        <span class="brand-logo">${CLOUD_LOGO_SVG}</span>
        <div>
          <h2 style="margin:0;">${escapeHtml(state.panelSettings.panelName)} — Status &amp; Knowledge Base</h2>
          <div class="muted">${escapeHtml(state.panelSettings.hostname)} · Edition: ${escapeHtml(state.panelSettings.panelMode)} · v${escapeHtml(state.panelSettings.panelVersion)}</div>
        </div>
      </div>
      <div class="row">
        <a href="/login"><button class="primary sm">Back to Panel Login</button></a>
      </div>
    </div>

    <div class="alert-banner ok">
      <div class="row between">
        <strong>All Core Cloud Subsystems Operational</strong>
        <span class="pill ok">${running} / ${total} Runtimes Running</span>
      </div>
    </div>

    ${anns.length ? `
    <div class="card">
      <h3>Service Announcements</h3>
      <div class="grid" style="gap:10px;">
        ${anns.map((a) => `
          <div class="alert-banner ${a.level === 'warn' || a.level === 'maintenance' ? 'warn' : ''}" style="margin:0;">
            <div class="row between"><strong>${escapeHtml(a.title)}</strong><span class="muted">${escapeHtml(a.createdAt.slice(0, 10))}</span></div>
            <div class="muted" style="margin-top:4px;color:var(--text);">${escapeHtml(a.body)}</div>
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div class="card">
      <h3>Service Stack Matrix</h3>
      <div class="grid grid-3">
        ${state.services.map((s) => `
          <div class="card" style="padding:12px;background:rgba(8,13,26,0.45);">
            <div class="row between">
              <strong>${escapeHtml(s.displayName)}</strong>
              <span class="pill ${s.status === 'running' ? 'ok' : 'warn'}">${escapeHtml(s.status)}</span>
            </div>
            <div class="muted" style="margin-top:4px;">v${escapeHtml(s.installedVersion)} · ${escapeHtml(s.category)}${s.port ? ` · :${s.port}` : ''}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="card">
      <h3>Knowledge Base &amp; Documentation</h3>
      <div class="grid grid-2">
        ${kbs.map((k) => `
          <div class="card" style="background:rgba(8,13,26,0.45);">
            <span class="pill info" style="margin-bottom:6px;">${escapeHtml(k.category)}</span>
            <h3 style="margin:4px 0 6px;">${escapeHtml(k.title)}</h3>
            <p class="muted" style="margin:0 0 8px;">${escapeHtml(k.summary)}</p>
            <div style="font-size:12.5px;color:#cbd5e1;">${escapeHtml(k.content)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  </div>
</body>
</html>`
}
