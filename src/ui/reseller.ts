import type { CloudState } from '../types'
import { CLOUD_FAVICON, CLOUD_LOGO_SVG } from './logo'
import { CLIENT_COMMON_JS, escapeHtml, SHARED_STYLES } from './shared'

export function renderResellerDashboardPage(username: string, state: CloudState): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(state.panelSettings.panelName)} — Reseller Partner</title>
  <link rel="icon" href="${CLOUD_FAVICON}" />
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-logo">${CLOUD_LOGO_SVG}</span>
        <div style="min-width:0;">
          <div style="font-weight:700;" id="rs-brand-name">Reseller Partner</div>
          <span class="brand-cloud-tag">PhoeniXServ Cloud</span>
          <div class="muted">${escapeHtml(state.panelSettings.hostname)}</div>
        </div>
      </div>

      <div class="nav-group">
        <div class="nav-label">Partner Workspace</div>
        <nav class="nav" id="reseller-nav">
          <button class="active" data-tab="overview"><span class="nav-left"><span>Overview &amp; Quotas</span></span></button>
          <button data-tab="clients"><span class="nav-left"><span>Clients &amp; Websites</span></span><span class="pill info" id="rs-client-count">0</span></button>
          <button data-tab="resources"><span class="nav-left"><span>Client Resources</span></span></button>
          <button data-tab="billing"><span class="nav-left"><span>Orders, Invoices &amp; Commission</span></span><span class="pill warn" id="rs-inv-count">0</span></button>
          <button data-tab="branding"><span class="nav-left"><span>White-Label Branding</span></span></button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div class="muted">Signed in as <strong>${escapeHtml(username)}</strong> (Reseller)</div>
        <div class="row">
          <button class="sm" id="rs-refresh" style="flex:1;">Refresh</button>
          <button class="sm danger" id="rs-logout">Logout</button>
        </div>
      </div>
    </aside>

    <main class="main">
      <div class="topbar">
        <div class="row">
          <button type="button" class="sm mobile-menu-btn" onclick="toggleSidebarMobile()">Menu</button>
          <div>
            <h2 class="topbar-title">Reseller Partner Console</h2>
            <div class="muted" id="rs-tagline">White-label cloud hosting, clients, quotas and commission</div>
          </div>
        </div>
        <div class="row">
          <span class="pill ok" id="rs-status-pill">Active</span>
          <a href="/client" class="muted">Client Area</a>
        </div>
      </div>

      <div id="rs-banner" class="alert-banner warn hidden"></div>

      <section class="tab-panel" id="tab-overview">
        <div class="grid grid-4" id="rs-kpis"></div>
        <div class="grid grid-2" style="margin-top:14px;">
          <div class="card">
            <div class="card-header">
              <h3>Resource Pool Usage</h3>
              <span class="pill pro" id="rs-pool-pill">Partner Pool</span>
            </div>
            <div id="rs-pools"></div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3>Partner Profile</h3>
              <span class="pill info" id="rs-commission">0% commission</span>
            </div>
            <div id="rs-profile"></div>
            <div class="muted" style="margin-top:10px;">Nameservers are shared with every client account you create.</div>
            <div class="row" style="margin-top:10px;">
              <button class="sm primary" onclick="switchTab('branding')">Edit White-Label Brand</button>
              <button class="sm" onclick="switchTab('clients')">Manage Clients</button>
            </div>
          </div>
        </div>
        <div class="grid grid-2" style="margin-top:14px;">
          <div class="card">
            <div class="card-header"><h3>Recent Client Websites</h3></div>
            <div class="table-wrap"><table><thead><tr><th>Domain</th><th>Client</th><th>Stack</th><th>Status</th></tr></thead><tbody id="rs-recent-sites"></tbody></table></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Latest Invoices</h3></div>
            <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Total</th><th>Commission</th><th>Status</th></tr></thead><tbody id="rs-recent-invoices"></tbody></table></div>
          </div>
        </div>
      </section>

      <section class="tab-panel hidden" id="tab-clients">
        <div class="card" style="margin-bottom:14px;">
          <div class="card-header">
            <div><h3>Create Client Account</h3><div class="muted">The client is provisioned inside your pool and gets a white-label client area.</div></div>
            <span class="pill info" id="rs-client-quota">0 / 0 clients</span>
          </div>
          <form id="rs-client-form" class="form-grid">
            <div class="field"><label>Full Name</label><input id="rs-cl-name" placeholder="Acme Studio" required /></div>
            <div class="field"><label>Email</label><input id="rs-cl-email" type="email" placeholder="ops@acme.io" required /></div>
            <div class="field"><label>Username</label><input id="rs-cl-user" placeholder="acme" required /></div>
            <div class="field"><label>Password</label><input id="rs-cl-pass" type="password" value="client123" required /></div>
            <div class="field"><label>Plan</label><select id="rs-cl-plan"></select></div>
            <div><button type="submit" class="primary" style="width:100%;">Create &amp; Provision Client</button></div>
          </form>
          <div id="rs-client-error" class="pill danger hidden" style="margin-top:10px;"></div>
        </div>
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h3>My Clients</h3><span class="pill" id="rs-clients-label">0</span></div>
            <div class="table-wrap"><table><thead><tr><th>Client</th><th>Plan / Disk</th><th>Wallet</th><th>Status</th><th>Actions</th></tr></thead><tbody id="rs-clients-tbody"></tbody></table></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Client Websites</h3><span class="pill" id="rs-sites-label">0</span></div>
            <div class="table-wrap"><table><thead><tr><th>Domain</th><th>Client</th><th>SSL</th><th>Status</th></tr></thead><tbody id="rs-sites-tbody"></tbody></table></div>
          </div>
        </div>
      </section>

      <section class="tab-panel hidden" id="tab-resources">
        <div class="card" style="margin-bottom:14px;">
          <div class="card-header">
            <h3>Client Resources (Files, Databases, Cron)</h3>
            <div class="row">
              <label class="muted">Client</label>
              <select id="rs-res-tenant" style="width:220px;"></select>
              <button class="sm primary" onclick="rsResLoad()">Load</button>
            </div>
          </div>
          <div class="subtabs" id="rs-res-subtabs">
            <button class="active" onclick="rsResSub('files', this)">Files</button>
            <button onclick="rsResSub('databases', this)">Databases</button>
            <button onclick="rsResSub('cron', this)">Cron Jobs</button>
          </div>
        </div>

        <div id="rsres-files">
          <div class="card">
            <h3>File Manager</h3>
            <div class="row" style="margin-bottom:10px;">
              <input id="rsfm-path" placeholder="Relative path (empty = root)" style="flex:1;" />
              <button class="sm primary" onclick="rsFmLoad()">Open</button>
              <button class="sm" onclick="rsFmUp()">Up</button>
            </div>
            <div class="row" style="margin-bottom:10px;">
              <input id="rsfm-new-name" placeholder="folder or filename.txt" style="flex:1;" />
              <button class="sm" onclick="rsFmMkdir()">+ Folder</button>
              <button class="sm success" onclick="rsFmNewFile()">+ File</button>
            </div>
            <div class="table-wrap" style="max-height:280px;overflow:auto;">
              <table><thead><tr><th>Name</th><th>Kind</th><th>Size</th><th>Actions</th></tr></thead><tbody id="rsfm-tbody"></tbody></table>
            </div>
            <div id="rsfm-editor-box" class="hidden" style="margin-top:12px;">
              <div class="row" style="justify-content:space-between;margin-bottom:6px;">
                <strong id="rsfm-editing-path"></strong>
                <button class="sm primary" onclick="rsFmSave()">Save</button>
              </div>
              <textarea id="rsfm-editor" rows="8"></textarea>
            </div>
          </div>
        </div>

        <div id="rsres-databases" class="hidden">
          <div class="card" style="margin-bottom:14px;">
            <h3>Create Database</h3>
            <form id="rsres-db-form" class="form-grid" style="margin-bottom:10px;">
              <div class="field"><label>Engine</label><select id="rsres-db-engine"><option value="mysql">MySQL</option><option value="postgresql">PostgreSQL</option><option value="redis">Redis</option></select></div>
              <div class="field"><label>DB Name</label><input id="rsres-db-name" placeholder="shop_db" required /></div>
              <div><button type="submit" class="primary">Create DB</button></div>
            </form>
          </div>
          <div class="card">
            <table><thead><tr><th>Name</th><th>Engine</th><th>User</th><th>Port</th><th></th></tr></thead><tbody id="rsres-db-tbody"></tbody></table>
          </div>
        </div>

        <div id="rsres-cron" class="hidden">
          <div class="card" style="margin-bottom:14px;">
            <h3>Cron Jobs</h3>
            <form id="rsres-cron-form" class="form-grid" style="margin-bottom:12px;">
              <div class="field"><label>Name</label><input id="rsres-cron-name" placeholder="Queue Worker" required /></div>
              <div class="field"><label>Schedule</label><input id="rsres-cron-sched" value="*/5 * * * *" required /></div>
              <div class="field"><label>Command</label><input id="rsres-cron-cmd" placeholder="php -v" required /></div>
              <div><button type="submit" class="primary">Add Cron</button></div>
            </form>
          </div>
          <div class="card">
            <table><thead><tr><th>Name</th><th>Schedule</th><th>Status</th><th>Last Output</th><th>Actions</th></tr></thead><tbody id="rsres-cron-tbody"></tbody></table>
          </div>
        </div>
      </section>

      <section class="tab-panel hidden" id="tab-billing">
        <div class="grid grid-4" id="rs-billing-kpis" style="margin-bottom:14px;"></div>
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header"><h3>Invoices Under My Clients</h3><span class="pill warn" id="rs-unpaid-label">0 unpaid</span></div>
            <div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Client</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody id="rs-invoices-tbody"></tbody></table></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Commission &amp; Wallet</h3></div>
            <div id="rs-commission-box"></div>
            <div id="rs-wallet-box" style="margin-top:12px;"></div>
            <div class="muted" style="margin-top:12px;">Commission is credited automatically to the partner wallet when an invoice is paid.</div>
          </div>
        </div>
      </section>

      <section class="tab-panel hidden" id="tab-branding">
        <div class="grid grid-2">
          <div class="card">
            <h3>White-Label Brand</h3>
            <form id="rs-brand-form" class="grid" style="gap:10px;">
              <div class="field"><label>Brand Name</label><input id="rs-edit-brand" required /></div>
              <div class="field"><label>Support Email</label><input id="rs-edit-support" type="email" required /></div>
              <div class="field"><label>Nameservers (comma separated)</label><input id="rs-edit-ns" placeholder="ns1.example.com, ns2.example.com" /></div>
              <button type="submit" class="primary">Save Branding</button>
            </form>
          </div>
          <div class="card">
            <h3>Client Area Preview</h3>
            <div class="empty-state" style="text-align:left;">
              <div style="font-weight:700;font-size:16px;" id="rs-preview-brand">Partner Cloud</div>
              <div class="muted" style="margin-top:4px;">Nameservers: <span id="rs-preview-ns">-</span></div>
              <div class="muted">Support: <span id="rs-preview-support">-</span></div>
            </div>
            <div class="row" style="margin-top:12px;">
              <a href="/client" target="_blank"><button type="button" class="sm">Open Client Area</button></a>
              <a href="/login" target="_blank"><button type="button" class="sm">Branded Login</button></a>
            </div>
          </div>
        </div>
      </section>
    </main>
  <div class="modal-backdrop" id="modal-backdrop" style="display:none;" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <div class="row between" style="margin-bottom:10px;">
        <h3 id="modal-title" style="margin:0;"></h3>
        <button class="sm" onclick="closeModal()">Close</button>
      </div>
      <div id="modal-body"></div>
    </div>
  </div>

  </div>

  <script>
    ${CLIENT_COMMON_JS}
    let RS_STATE = null;
    let RS_SUMMARY = null;
    let RS_PROFILE = null;

    function switchTab(tabId) {
      document.querySelectorAll('#reseller-nav button').forEach(function (b) {
        b.classList.toggle('active', b.dataset.tab === tabId);
      });
      document.querySelectorAll('.tab-panel').forEach(function (p) {
        p.classList.toggle('hidden', p.id !== 'tab-' + tabId);
      });
      var sb = document.querySelector('.sidebar');
      if (sb) sb.classList.remove('open');
    }
    document.querySelectorAll('#reseller-nav button').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });
    document.getElementById('rs-refresh').addEventListener('click', function () { loadReseller(); });
    document.getElementById('rs-logout').addEventListener('click', async function () {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    });

    function rsBar(label, used, max, suffix) {
      var pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
      return '<div style="margin-bottom:12px;">' +
        '<div class="row between"><strong style="font-size:12.5px;">' + esc(label) + '</strong>' +
        '<span class="muted">' + esc(used) + (max ? ' / ' + esc(max) : '') + ' ' + esc(suffix || '') + '</span></div>' +
        '<div class="bar" style="margin-top:5px;"><span style="width:' + pct + '%"></span></div>' +
        '</div>';
    }
    function rsPlanName(planId) {
      var plan = (RS_STATE.plans || []).find(function (p) { return p.id === planId; });
      return plan ? plan.name : (planId || 'Standard');
    }

    function renderReseller() {
      var s = RS_STATE;
      var summary = RS_SUMMARY || {};
      var profile = RS_PROFILE || summary.profile || null;
      var usage = summary.usage || {};
      if (profile) {
        RS_PROFILE = profile;
        document.getElementById('rs-brand-name').textContent = profile.brandName || profile.name;
        document.getElementById('rs-tagline').textContent = (profile.company || profile.name) + ' · white-label cloud hosting partner';
        var pill = document.getElementById('rs-status-pill');
        pill.textContent = profile.status === 'active' ? 'Active Partner' : 'Suspended';
        pill.className = 'pill ' + (profile.status === 'active' ? 'ok' : 'danger');
        document.getElementById('rs-commission').textContent = (profile.commissionPct || 0) + '% commission';
        document.getElementById('rs-commission-box').innerHTML =
          '<div class="metric-val">$' + esc(profile.walletBalance || 0) + '</div>' +
          '<div class="muted">Wallet balance · ' + esc(profile.commissionPct || 0) + '% commission on paid invoices</div>';
        document.getElementById('rs-wallet-box').innerHTML =
          '<div class="row between"><span class="muted">Commission earned</span><strong>$' + esc(profile.walletBalance || 0) + '</strong></div>' +
          '<div class="row between" style="margin-top:6px;"><span class="muted">Paid client revenue</span><strong>$' + esc(usage.paidRevenue || 0) + '</strong></div>';
        document.getElementById('rs-pool-pill').textContent = (profile.maxClients || 0) + ' client pool';
        document.getElementById('rs-pools').innerHTML =
          rsBar('Clients', usage.clients || 0, profile.maxClients || 0, '') +
          rsBar('Websites', usage.sites || 0, profile.maxSites || 0, '') +
          rsBar('Disk', usage.diskUsedMb || 0, profile.maxDiskMb || 0, 'MB');
        document.getElementById('rs-client-quota').textContent = (usage.clients || 0) + ' / ' + (profile.maxClients || 0) + ' clients';
        document.getElementById('rs-clients-label').textContent = String((usage.clients || 0));
        document.getElementById('rs-sites-label').textContent = String((usage.sites || 0));
        document.getElementById('rs-unpaid-label').textContent = String(usage.unpaidInvoices || 0) + ' unpaid';
        document.getElementById('rs-profile').innerHTML =
          '<div class="row between"><span class="muted">Partner</span><strong>' + esc(profile.name) + '</strong></div>' +
          '<div class="row between" style="margin-top:6px;"><span class="muted">Brand</span><strong>' + esc(profile.brandName) + '</strong></div>' +
          '<div class="row between" style="margin-top:6px;"><span class="muted">Support</span><strong>' + esc(profile.supportEmail || profile.email) + '</strong></div>' +
          '<div class="row between" style="margin-top:6px;"><span class="muted">Nameservers</span><strong style="font-size:11px;">' + esc((profile.nameservers || []).join(', ')) + '</strong></div>';
        document.getElementById('rs-edit-brand').value = profile.brandName || '';
        document.getElementById('rs-edit-support').value = profile.supportEmail || profile.email || '';
        document.getElementById('rs-edit-ns').value = (profile.nameservers || []).join(', ');
        document.getElementById('rs-preview-brand').textContent = (profile.brandName || 'Partner Cloud') + ' Client Area';
        document.getElementById('rs-preview-ns').textContent = (profile.nameservers || []).join(', ') || '-';
        document.getElementById('rs-preview-support').textContent = profile.supportEmail || profile.email || '-';
      }

      var kpis = [
        { title: 'Clients', val: (usage.clients || 0) + ' / ' + (usage.maxClients || 0), sub: 'Provisioned in your pool' },
        { title: 'Websites', val: (usage.sites || 0) + ' / ' + (usage.maxSites || 0), sub: 'Across all clients' },
        { title: 'Wallet', val: '$' + (profile ? profile.walletBalance || 0 : 0), sub: 'Commission balance' },
        { title: 'Revenue', val: '$' + (usage.paidRevenue || 0), sub: (usage.unpaidInvoices || 0) + ' unpaid invoice(s)' }
      ];
      document.getElementById('rs-kpis').innerHTML = kpis.map(function (c) {
        return '<div class="card stat-card"><div class="muted">' + esc(c.title) + '</div><div class="metric-val">' + esc(c.val) + '</div><div class="muted">' + esc(c.sub) + '</div></div>';
      }).join('');
      document.getElementById('rs-billing-kpis').innerHTML = kpis.slice(2).concat([
        { title: 'Commission %', val: (profile ? profile.commissionPct || 0 : 0) + '%', sub: 'Per paid invoice' }
      ]).map(function (c) {
        return '<div class="card stat-card"><div class="muted">' + esc(c.title) + '</div><div class="metric-val">' + esc(c.val) + '</div><div class="muted">' + esc(c.sub) + '</div></div>';
      }).join('');

      var clients = s.tenants || [];
      document.getElementById('rs-client-count').textContent = String(clients.length);
      document.getElementById('rs-inv-count').textContent = String((s.invoices || []).filter(function (i) { return i.status !== 'paid'; }).length);
      document.getElementById('rs-clients-tbody').innerHTML = clients.length ? clients.map(function (t) {
        return '<tr><td><strong>' + esc(t.name) + '</strong><div class="muted">' + esc(t.email) + '</div></td>' +
          '<td>' + esc(rsPlanName(t.planId)) + '<div class="muted">' + esc(t.diskUsedMb || 0) + ' MB</div></td>' +
          '<td>$' + esc(t.walletBalance || 0) + '</td>' +
          '<td><span class="pill ' + (t.status === 'active' ? 'ok' : 'danger') + '">' + esc(t.status) + '</span></td>' +
          '<td><button class="sm ' + (t.status === 'active' ? 'warn' : 'success') + '" onclick="toggleClient(\\'' + esc(t.id) + '\\', \\'' + (t.status === 'active' ? 'suspend' : 'unsuspend') + '\\')">' + (t.status === 'active' ? 'Suspend' : 'Unsuspend') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="5"><div class="empty-state">No clients yet. Create your first client account above.</div></td></tr>';

      var sites = s.sites || [];
      document.getElementById('rs-sites-tbody').innerHTML = sites.length ? sites.map(function (site) {
        var tenant = clients.find(function (t) { return t.id === site.tenantId; });
        return '<tr><td><strong>' + esc(site.domain) + '</strong></td><td>' + esc(tenant ? tenant.name : site.tenantId) + '</td>' +
          '<td>' + (site.sslEnabled ? '<span class="pill ok">HTTPS</span>' : '<span class="pill warn">HTTP</span>') + '</td>' +
          '<td><span class="pill ' + (site.status === 'active' ? 'ok' : 'danger') + '">' + esc(site.status) + '</span></td></tr>';
      }).join('') : '<tr><td colspan="4"><div class="empty-state">No websites in your pool yet.</div></td></tr>';
      document.getElementById('rs-recent-sites').innerHTML = sites.slice(0, 5).map(function (site) {
        return '<tr><td>' + esc(site.domain) + '</td><td>' + esc((clients.find(function (t) { return t.id === site.tenantId; }) || {}).name || site.tenantId) + '</td><td>' + esc(site.webServer) + '</td><td><span class="pill ' + (site.status === 'active' ? 'ok' : 'danger') + '">' + esc(site.status) + '</span></td></tr>';
      }).join('') || '<tr><td colspan="4"><div class="empty-state">No websites yet.</div></td></tr>';

      var invoices = s.invoices || [];
      document.getElementById('rs-invoices-tbody').innerHTML = invoices.length ? invoices.map(function (inv) {
        var tenant = clients.find(function (t) { return t.id === inv.tenantId; });
        return '<tr><td><strong>' + esc(inv.number) + '</strong><div class="muted">' + esc(inv.description) + '</div></td>' +
          '<td>' + esc(tenant ? tenant.name : inv.tenantId) + '</td><td>$' + esc(inv.total) + '</td>' +
          '<td><span class="pill ' + (inv.status === 'paid' ? 'ok' : (inv.status === 'overdue' ? 'danger' : 'warn')) + '">' + esc(inv.status) + '</span></td>' +
          '<td><a href="/api/billing/invoices/' + esc(inv.id) + '/receipt" target="_blank"><button class="sm">Receipt</button></a></td></tr>';
      }).join('') : '<tr><td colspan="5"><div class="empty-state">No invoices yet.</div></td></tr>';
      document.getElementById('rs-recent-invoices').innerHTML = invoices.slice(0, 5).map(function (inv) {
        var commission = profile ? Math.round(((inv.total * (profile.commissionPct || 0)) / 100) * 100) / 100 : 0;
        return '<tr><td>' + esc(inv.number) + '</td><td>$' + esc(inv.total) + '</td><td>$' + esc(commission) + '</td><td><span class="pill ' + (inv.status === 'paid' ? 'ok' : 'warn') + '">' + esc(inv.status) + '</span></td></tr>';
      }).join('') || '<tr><td colspan="4"><div class="empty-state">No invoices yet.</div></td></tr>';

      var planSel = document.getElementById('rs-cl-plan');
      if (planSel) {
        planSel.innerHTML = (s.plans || []).map(function (p) {
          return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' · $' + esc(p.priceMonthly) + '/mo</option>';
        }).join('');
      }

      var banner = document.getElementById('rs-banner');
      if (profile && profile.status !== 'active') {
        banner.textContent = 'Your reseller account is suspended. Client provisioning and new orders are disabled.';
        banner.classList.remove('hidden');
      } else if ((usage.clients || 0) >= (usage.maxClients || 0) && (usage.maxClients || 0) > 0) {
        banner.textContent = 'Client pool is full. Contact the root administrator to raise your quota.';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    async function loadReseller() {
      var results = await Promise.all([api('/api/state'), api('/api/reseller/summary')]);
      RS_STATE = results[0];
      RS_SUMMARY = results[1];
      RS_PROFILE = RS_SUMMARY.profile;
      renderReseller();
    }
    async function toggleClient(id, action) {
      try {
        await api('/api/billing/tenants/' + encodeURIComponent(id) + '/' + action, { method: 'POST' });
        toast('Client ' + action + 'd', 'ok');
        await loadReseller();
      } catch (err) { toast(err.message, 'danger'); }
    }
    document.getElementById('rs-client-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var errBox = document.getElementById('rs-client-error');
      errBox.classList.add('hidden');
      try {
        await api('/api/billing/tenants', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('rs-cl-name').value,
            email: document.getElementById('rs-cl-email').value,
            username: document.getElementById('rs-cl-user').value,
            password: document.getElementById('rs-cl-pass').value,
            planId: document.getElementById('rs-cl-plan').value
          })
        });
        toast('Client account created and provisioned', 'ok');
        document.getElementById('rs-cl-name').value = '';
        document.getElementById('rs-cl-email').value = '';
        document.getElementById('rs-cl-user').value = '';
        await loadReseller();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });
    document.getElementById('rs-brand-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!RS_PROFILE) return;
      try {
        await api('/api/resellers/' + encodeURIComponent(RS_PROFILE.id), {
          method: 'PATCH',
          body: JSON.stringify({
            brandName: document.getElementById('rs-edit-brand').value,
            supportEmail: document.getElementById('rs-edit-support').value,
            nameservers: document.getElementById('rs-edit-ns').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
          })
        });
        toast('White-label branding saved', 'ok');
        await loadReseller();
      } catch (err) { toast(err.message, 'danger'); }
    });

    let RS_RES_TENANT = '';
    let RSFM_DIR = '';
    let RSFM_EDITING = '';

    function rsResSub(name, btn) {
      document.querySelectorAll('#rs-res-subtabs button').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.getElementById('rsres-files').classList.toggle('hidden', name !== 'files');
      document.getElementById('rsres-databases').classList.toggle('hidden', name !== 'databases');
      document.getElementById('rsres-cron').classList.toggle('hidden', name !== 'cron');
    }

    function rsResTenantQ() {
      var sel = document.getElementById('rs-res-tenant');
      var v = sel ? sel.value : '';
      RS_RES_TENANT = v;
      return v ? ('?tenantId=' + encodeURIComponent(v)) : '';
    }

    function rsResPopulateTenants() {
      var sel = document.getElementById('rs-res-tenant');
      if (!sel) return;
      var clients = (RS_STATE && RS_STATE.tenants) || [];
      if (sel.options.length === 0) {
        sel.innerHTML = clients.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>'; }).join('');
      }
      if (!RS_RES_TENANT && clients.length) { RS_RES_TENANT = clients[0].id; sel.value = RS_RES_TENANT; }
    }

    async function rsResLoad() {
      rsResPopulateTenants();
      RS_RES_TENANT = document.getElementById('rs-res-tenant').value;
      await rsFmLoad('');
      await rsResLoadDbs();
      await rsResLoadCron();
    }

    async function rsFmLoad(relPath) {
      if (typeof relPath === 'string') { RSFM_DIR = relPath; var inp = document.getElementById('rsfm-path'); if (inp) inp.value = relPath; }
      else { RSFM_DIR = document.getElementById('rsfm-path').value.trim(); }
      try {
        var res = await api('/api/hosting/files?path=' + encodeURIComponent(RSFM_DIR) + (RS_RES_TENANT ? '&tenantId=' + encodeURIComponent(RS_RES_TENANT) : ''));
        if (res.kind === 'file') {
          RSFM_EDITING = res.path;
          document.getElementById('rsfm-editing-path').textContent = res.path;
          document.getElementById('rsfm-editor').value = res.content || '';
          document.getElementById('rsfm-editor-box').classList.remove('hidden');
          return;
        }
        document.getElementById('rsfm-tbody').innerHTML = (res.entries || []).map(function (ent) {
          var next = RSFM_DIR ? (RSFM_DIR.replace(/\/$/, '') + '/' + ent.name) : ent.name;
          var actions = (ent.kind === 'file' ? '<button class="sm" onclick="rsFmEdit(\'' + esc(next) + '\')">Edit</button> ' : '') +
            '<button class="sm" onclick="rsFmRename(\'' + esc(next) + '\')">Rename</button> ' +
            '<button class="sm danger" onclick="rsFmDelete(\'' + esc(next) + '\')">Del</button>';
          return '<tr><td><a href="#" onclick="rsFmLoad(\'' + esc(next) + '\');return false;">' + (ent.kind === 'dir' ? '[DIR] ' : '') + esc(ent.name) + '</a></td><td>' + esc(ent.kind) + '</td><td>' + esc(ent.size) + ' B</td><td>' + actions + '</td></tr>';
        }).join('');
      } catch (err) { toast(err.message, 'danger'); }
    }
    function rsFmUp() { var parts = RSFM_DIR.split('/').filter(Boolean); parts.pop(); rsFmLoad(parts.join('/')); }
    async function rsFmMkdir() { var n = document.getElementById('rsfm-new-name').value.trim(); if (!n) return; await api('/api/hosting/files/write' + rsResTenantQ(), { method: 'POST', body: JSON.stringify({ path: RSFM_DIR ? (RSFM_DIR + '/' + n) : n, mkdir: true }) }); rsFmLoad(RSFM_DIR); }
    async function rsFmNewFile() { var n = document.getElementById('rsfm-new-name').value.trim(); if (!n) return; await api('/api/hosting/files/write' + rsResTenantQ(), { method: 'POST', body: JSON.stringify({ path: RSFM_DIR ? (RSFM_DIR + '/' + n) : n, content: '' }) }); rsFmLoad(RSFM_DIR); }
    async function rsFmEdit(path) {
      try {
        var res = await api('/api/hosting/files?path=' + encodeURIComponent(path) + (RS_RES_TENANT ? '&tenantId=' + encodeURIComponent(RS_RES_TENANT) : ''));
        if (res.kind !== 'file') { await rsFmLoad(path); return; }
        RSFM_EDITING = res.path;
        document.getElementById('rsfm-editing-path').textContent = '/' + res.path;
        document.getElementById('rsfm-editor').value = res.content || '';
        document.getElementById('rsfm-editor-box').classList.remove('hidden');
      } catch (err) { toast(err.message, 'danger'); }
    }
    async function rsFmRename(rel) {
      var to = prompt('New relative path:', rel);
      if (!to || to === rel) return;
      try { await api('/api/hosting/files/rename' + rsResTenantQ(), { method: 'POST', body: JSON.stringify({ from: rel, to: to.trim() }) }); toast('Renamed', 'ok'); await rsFmLoad(RSFM_DIR); }
      catch (err) { toast(err.message, 'danger'); }
    }
    async function rsFmDelete(rel) {
      try { await api('/api/hosting/files?path=' + encodeURIComponent(rel) + (RS_RES_TENANT ? '&tenantId=' + encodeURIComponent(RS_RES_TENANT) : ''), { method: 'DELETE' }); rsFmLoad(RSFM_DIR); }
      catch (err) { toast(err.message, 'danger'); }
    }
    async function rsFmSave() {
      if (!RSFM_EDITING) return;
      await api('/api/hosting/files/write' + rsResTenantQ(), { method: 'POST', body: JSON.stringify({ path: RSFM_EDITING, content: document.getElementById('rsfm-editor').value }) });
      toast('Saved ' + RSFM_EDITING);
    }

    async function rsResLoadDbs() {
      try {
        var dbs = await api('/api/hosting/databases');
        var filtered = dbs.filter(function (d) { return !RS_RES_TENANT || d.tenantId === RS_RES_TENANT; });
        document.getElementById('rsres-db-tbody').innerHTML = filtered.map(function (d) {
          return '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.engine) + '</td><td>' + esc(d.username || '-') + '</td><td>' + esc(d.port) + '</td><td class="row">' +
            '<button class="sm" onclick="rsDbConn(\'' + esc(d.id) + '\')">Conn</button> ' +
            '<button class="sm" onclick="rsDbQuery(\'' + esc(d.id) + '\')">Query</button> ' +
            '<button class="sm danger" onclick="rsDbDel(\'' + esc(d.id) + '\')">Del</button></td></tr>';
        }).join('') || '<tr><td colspan="5"><div class="empty-state">No databases for this client.</div></td></tr>';
      } catch (err) { toast(err.message, 'danger'); }
    }
    document.getElementById('rsres-db-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      try {
        await api('/api/hosting/databases', { method: 'POST', body: JSON.stringify({ engine: document.getElementById('rsres-db-engine').value, name: document.getElementById('rsres-db-name').value, tenantId: RS_RES_TENANT }) });
        toast('DB created', 'ok');
        await rsResLoadDbs();
      } catch (err) { toast(err.message, 'danger'); }
    });
    function rsDbConn(id) {
      // find in last fetched not stored; fetch via state? We'll query databases again quickly
      api('/api/hosting/databases').then(function (dbs) {
        var db = dbs.find(function (x) { return x.id === id; });
        if (!db) return;
        openModal('Database Connection', '<pre>' + esc(JSON.stringify({ host: db.host, port: db.port, database: db.name, username: db.username, engine: db.engine }, null, 2)) + '</pre>');
      }).catch(function (e) { toast(e.message, 'danger'); });
    }
    async function rsDbQuery(id) {
      var sql = prompt('SQL to execute:');
      if (!sql) return;
      try {
        var r = await api('/api/hosting/databases/' + encodeURIComponent(id) + '/query', { method: 'POST', body: JSON.stringify({ sql: sql }) });
        openModal('Query Result', '<pre>' + esc(r.output || r.stderr || 'OK') + '</pre>');
      } catch (e) { toast(e.message, 'danger'); }
    }
    async function rsDbDel(id) {
      try { await api('/api/hosting/databases/' + encodeURIComponent(id), { method: 'DELETE' }); toast('Deleted', 'ok'); await rsResLoadDbs(); }
      catch (e) { toast(e.message, 'danger'); }
    }

    async function rsResLoadCron() {
      try {
        var jobs = await api('/api/hosting/cron');
        var filtered = jobs.filter(function (c) { return !RS_RES_TENANT || c.tenantId === RS_RES_TENANT; });
        document.getElementById('rsres-cron-tbody').innerHTML = filtered.map(function (c) {
          return '<tr><td><strong>' + esc(c.name) + '</strong><div class="muted"><code>' + esc(c.command) + '</code></div></td><td><code>' + esc(c.schedule) + '</code></td>' +
            '<td>' + (c.enabled ? '<span class="pill ok">enabled</span>' : '<span class="pill warn">disabled</span>') + '</td>' +
            '<td>' + esc(c.lastOutput || 'Never run') + '</td>' +
            '<td class="row"><button class="sm success" onclick="rsCronRun(\'' + esc(c.id) + '\')">Run</button>' +
            '<button class="sm" onclick="rsCronEdit(\'' + esc(c.id) + '\')">Edit</button>' +
            '<button class="sm" onclick="rsCronToggle(\'' + esc(c.id) + '\', ' + (c.enabled ? 'false' : 'true') + ')">' + (c.enabled ? 'Disable' : 'Enable') + '</button>' +
            '<button class="sm danger" onclick="rsCronDel(\'' + esc(c.id) + '\')">Del</button></td></tr>';
        }).join('') || '<tr><td colspan="5"><div class="empty-state">No cron jobs for this client.</div></td></tr>';
      } catch (err) { toast(err.message, 'danger'); }
    }
    document.getElementById('rsres-cron-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      try {
        await api('/api/hosting/cron', { method: 'POST', body: JSON.stringify({ name: document.getElementById('rsres-cron-name').value, schedule: document.getElementById('rsres-cron-sched').value, command: document.getElementById('rsres-cron-cmd').value, tenantId: RS_RES_TENANT }) });
        toast('Cron created', 'ok');
        await rsResLoadCron();
      } catch (err) { toast(err.message, 'danger'); }
    });
    async function rsCronRun(id) { try { var r = await api('/api/hosting/cron/' + encodeURIComponent(id) + '/run', { method: 'POST' }); toast('Cron finished: ' + r.lastStatus); await rsResLoadCron(); } catch (e) { toast(e.message, 'danger'); } }
    async function rsCronEdit(id) {
      var jobs = await api('/api/hosting/cron');
      var job = jobs.find(function (c) { return c.id === id; });
      if (!job) return;
      var name = prompt('Cron name:', job.name); if (name === null) return;
      var schedule = prompt('Schedule:', job.schedule); if (schedule === null) return;
      var command = prompt('Command:', job.command); if (command === null) return;
      try { await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ name: name.trim(), schedule: schedule.trim(), command: command.trim() }) }); toast('Cron updated', 'ok'); await rsResLoadCron(); }
      catch (e) { toast(e.message, 'danger'); }
    }
    async function rsCronToggle(id, enabled) {
      try { await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ enabled: Boolean(enabled) }) }); toast(enabled ? 'Cron enabled' : 'Cron disabled'); await rsResLoadCron(); }
      catch (e) { toast(e.message, 'danger'); }
    }
    async function rsCronDel(id) { try { await api('/api/hosting/cron/' + encodeURIComponent(id), { method: 'DELETE' }); toast('Deleted', 'ok'); await rsResLoadCron(); } catch (e) { toast(e.message, 'danger'); } }

    document.getElementById('rs-res-tenant').addEventListener('change', function () { RS_RES_TENANT = this.value; });

    var __origLoadReseller = loadReseller;
    loadReseller = async function () {
      await __origLoadReseller();
      rsResPopulateTenants();
    };


        loadReseller().catch(function (e) { toast(e.message, 'danger'); });
  </script>
</body>
</html>`
}
