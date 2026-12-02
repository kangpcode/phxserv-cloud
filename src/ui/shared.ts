export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export const SHARED_STYLES = `
:root {
  --bg: #080d1a;
  --bg-elev: #0e1629;
  --bg-card: #131e36;
  --bg-hover: #1a2847;
  --border: #233356;
  --border-strong: #32497a;
  --text: #eef2ff;
  --muted: #94a3b8;
  --dim: #64748b;
  --accent: #38bdf8;
  --accent-strong: #0284c7;
  --indigo: #6366f1;
  --ok: #10b981;
  --warn: #f59e0b;
  --danger: #ef4444;
  --purple: #a78bfa;
  --shadow: 0 12px 32px rgba(2, 6, 23, 0.45);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13.5px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
code, pre, .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
button, input, select, textarea { font: inherit; color: inherit; }

button {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--border);
  background: #1a2744;
  color: var(--text);
  border-radius: 8px;
  padding: 0 13px;
  height: 34px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 0.14s ease, border-color 0.14s ease, transform 0.08s ease, opacity 0.14s ease;
}
button:hover:not(:disabled) { background: #23355c; border-color: var(--border-strong); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: 0.55; cursor: not-allowed; }
button.primary {
  background: linear-gradient(135deg, #0284c7, #4f46e5);
  border-color: rgba(56, 189, 248, 0.55);
  color: #fff;
  font-weight: 600;
}
button.primary:hover:not(:disabled) { filter: brightness(1.08); }
button.secondary { background: #131e36; border-color: var(--border); }
button.ghost { background: transparent; border-color: transparent; color: var(--muted); }
button.ghost:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); border-color: transparent; }
button.success { background: #059669; border-color: #10b981; color: #fff; font-weight: 600; }
button.warn { background: #b45309; border-color: #f59e0b; color: #fff; font-weight: 600; }
button.danger { background: #b91c1c; border-color: #ef4444; color: #fff; font-weight: 600; }
button.sm { height: 28px; padding: 0 10px; font-size: 12px; border-radius: 6px; }
button.xs { height: 24px; padding: 0 8px; font-size: 11px; border-radius: 5px; }

input, select, textarea {
  width: 100%;
  background: #0a1020;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 7px 11px;
  color: var(--text);
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
input:not([type="checkbox"]):not([type="radio"]), select { height: 34px; }
input:focus, select:focus, textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15);
}

.layout { display: grid; grid-template-columns: 268px 1fr; min-height: 100vh; }
.sidebar {
  background: var(--bg-elev);
  border-right: 1px solid var(--border);
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px 12px;
  border-bottom: 1px solid var(--border);
}
.brand-logo {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 8px 22px rgba(37, 99, 235, 0.38);
}
.brand-logo svg { width: 100%; height: 100%; display: block; }
.brand-cloud-tag {
  display: inline-flex; align-self: flex-start; margin-top: 2px;
  font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em;
  color: #7dd3fc; text-transform: uppercase;
}
.brand-badge {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 10px;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 16px;
  color: #fff;
  box-shadow: 0 6px 16px rgba(56, 189, 248, 0.28);
}
.brand-logo {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 8px 22px rgba(37, 99, 235, 0.38);
}
.brand-logo svg { width: 100%; height: 100%; display: block; }
.brand-cloud-tag {
  display: inline-flex; align-self: flex-start; margin-top: 2px;
  font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em;
  color: #7dd3fc; text-transform: uppercase;
}
.brand-logo {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 8px 22px rgba(37, 99, 235, 0.38);
}
.brand-logo svg { width: 100%; height: 100%; display: block; }
.brand-cloud-tag {
  display: inline-flex; align-self: flex-start; margin-top: 2px;
  font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em;
  color: #7dd3fc; text-transform: uppercase;
}
.brand-logo {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 8px 22px rgba(37, 99, 235, 0.38);
}
.brand-logo svg { width: 100%; height: 100%; display: block; }
.brand-wordmark { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
.brand-wordmark strong { font-size: 14.5px; letter-spacing: -0.01em; }
.brand-cloud-tag {
  display: inline-flex; align-self: flex-start; margin-top: 2px;
  font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em;
  color: #7dd3fc; text-transform: uppercase;
}
.nav-group { display: flex; flex-direction: column; gap: 3px; margin-top: 6px; }
.nav-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dim);
  padding: 6px 10px 3px;
}
.nav { display: flex; flex-direction: column; gap: 3px; }
.nav button {
  width: 100%;
  height: auto;
  min-height: 35px;
  text-align: left;
  justify-content: space-between;
  background: transparent;
  border: 1px solid transparent;
  padding: 7px 10px;
  border-radius: 8px;
  color: var(--muted);
  font-weight: 500;
  position: relative;
}
.nav button .nav-left { display: inline-flex; align-items: center; gap: 9px; min-width: 0; }
.nav button .nav-left span { overflow: hidden; text-overflow: ellipsis; }
.nav button:hover { background: var(--bg-hover); color: var(--text); border-color: transparent; }
.nav button.active {
  background: linear-gradient(90deg, rgba(56, 189, 248, 0.16), rgba(99, 102, 241, 0.10));
  border-color: rgba(56, 189, 248, 0.42);
  color: #fff;
  font-weight: 600;
}
.nav button.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  bottom: 7px;
  width: 3px;
  border-radius: 99px;
  background: var(--accent);
}
.sidebar-footer {
  margin-top: auto;
  border-top: 1px solid var(--border);
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.main { padding: 18px 24px 48px; overflow-x: hidden; min-width: 0; }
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
.topbar-title { margin: 0; font-size: 19px; font-weight: 700; letter-spacing: -0.01em; }
.mobile-menu-btn { display: none; }

.subtabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--border);
  padding-bottom: 10px;
}
.subtabs button {
  height: 31px;
  background: transparent;
  border-color: transparent;
  color: var(--muted);
  font-size: 12.5px;
}
.subtabs button:hover { background: var(--bg-hover); color: var(--text); }
.subtabs button.active {
  background: rgba(56, 189, 248, 0.15);
  border-color: rgba(56, 189, 248, 0.4);
  color: #fff;
  font-weight: 600;
}

.grid { display: grid; gap: 14px; }
.grid-2 { grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); }
.grid-3 { grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); }
.grid-4 { grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
}
.card-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.card h3 { margin: 0 0 10px; font-size: 15px; font-weight: 600; }
.card-header h3 { margin: 0; }
.metric-val { font-size: 23px; font-weight: 700; margin: 4px 0; letter-spacing: -0.02em; }
.muted { color: var(--muted); font-size: 12px; }

.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: #0e1629;
  font-weight: 600;
  line-height: 1.4;
}
.pill.ok { border-color: rgba(16,185,129,.5); color: #34d399; background: rgba(16,185,129,.12); }
.pill.warn { border-color: rgba(245,158,11,.5); color: #fbbf24; background: rgba(245,158,11,.12); }
.pill.danger { border-color: rgba(239,68,68,.5); color: #f87171; background: rgba(239,68,68,.12); }
.pill.info { border-color: rgba(56,189,248,.5); color: #7dd3fc; background: rgba(56,189,248,.12); }
.pill.pro { border-color: rgba(167,139,250,.55); color: #c4b5fd; background: rgba(167,139,250,.14); }

.table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 9px; background: rgba(8,13,26,0.35); }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 9px 11px; border-bottom: 1px solid rgba(35,51,86,0.65); text-align: left; vertical-align: middle; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: rgba(26, 40, 71, 0.35); }
th { color: var(--muted); font-weight: 600; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; background: rgba(14,22,41,0.8); }

.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.between { justify-content: space-between; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 10px; align-items: end; }
.field label { display: block; font-size: 11.5px; font-weight: 500; color: var(--muted); margin-bottom: 4px; }

.bar { height: 7px; border-radius: 999px; background: #091020; overflow: hidden; border: 1px solid var(--border); }
.bar > span { display: block; height: 100%; background: linear-gradient(90deg, #38bdf8, #10b981); transition: width 0.25s ease; }

.empty-state {
  padding: 28px 16px;
  text-align: center;
  color: var(--muted);
  border: 1px dashed var(--border);
  border-radius: 10px;
  background: rgba(8,13,26,0.35);
}

.toast-wrap {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 420px;
}
.toast {
  padding: 10px 14px;
  border-radius: 10px;
  background: #0d1526;
  border: 1px solid var(--accent);
  color: #fff;
  box-shadow: var(--shadow);
  font-size: 13px;
  animation: slideIn 0.16s ease-out;
}
.toast.ok { border-color: var(--ok); }
.toast.warn { border-color: var(--warn); }
.toast.danger { border-color: var(--danger); }
@keyframes slideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

.modal-backdrop {
  position: fixed; inset: 0; background: rgba(2,6,23,0.78); backdrop-filter: blur(4px);
  display: none; place-items: center; z-index: 9998; padding: 20px;
}
.modal {
  background: var(--bg-card); border: 1px solid var(--border-strong); border-radius: 14px;
  max-width: 860px; width: 100%; max-height: 88vh; overflow: auto; padding: 20px;
  box-shadow: 0 24px 60px rgba(0,0,0,0.65);
}
pre {
  background: #070c18; border: 1px solid var(--border); border-radius: 8px;
  padding: 12px; overflow: auto; font-size: 12px; white-space: pre-wrap; margin: 0;
}
.term-out {
  background: #040812; color: #34d399; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  min-height: 230px; max-height: 360px; overflow: auto; padding: 12px; border-radius: 8px; border: 1px solid var(--border);
  white-space: pre-wrap;
}
.alert-banner {
  border-radius: 10px;
  padding: 12px 15px;
  border: 1px solid var(--border);
  background: rgba(56, 189, 248, 0.09);
  margin-bottom: 14px;
}
.alert-banner.warn { border-color: rgba(245, 158, 11, 0.55); background: rgba(245, 158, 11, 0.10); }
.alert-banner.ok { border-color: rgba(16, 185, 129, 0.55); background: rgba(16, 185, 129, 0.10); }
.hidden { display: none !important; }

/* Live telemetry charts */
.live-dot {
  width: 8px; height: 8px; border-radius: 999px; background: var(--ok);
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55);
  animation: livePulse 1.8s ease-out infinite;
}
@keyframes livePulse {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
  70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}
.legend-item { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--muted); }
.legend-swatch { width: 10px; height: 10px; border-radius: 3px; }
.legend-swatch.cpu { background: #38bdf8; box-shadow: 0 0 8px rgba(56,189,248,.8); }
.legend-swatch.mem { background: #a78bfa; box-shadow: 0 0 8px rgba(167,139,250,.8); }
.chart-board { width: 100%; overflow: hidden; border-radius: 10px; background: linear-gradient(180deg, rgba(7,12,24,0.4), rgba(7,12,24,0.05)); }
.chart-board svg { width: 100%; height: 100%; display: block; }
.chart-grid-line { stroke: rgba(148, 163, 184, 0.14); stroke-width: 1; stroke-dasharray: 3 6; }
.chart-line { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.chart-line.cpu { stroke: #38bdf8; filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.55)); }
.chart-line.mem { stroke: #a78bfa; stroke-width: 2; filter: drop-shadow(0 0 5px rgba(167, 139, 250, 0.4)); }
.chart-dot { stroke: #071020; stroke-width: 2; }
.chart-dot.cpu { fill: #38bdf8; }
.chart-dot.mem { fill: #a78bfa; }
.stat-card {
  position: relative; overflow: hidden;
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.stat-card:hover { transform: translateY(-2px); border-color: var(--border-strong); }
.stat-card::after {
  content: ''; position: absolute; inset: auto -30% -60% auto; width: 150px; height: 150px;
  background: radial-gradient(circle, rgba(56,189,248,0.16), transparent 65%);
  pointer-events: none;
}
.metric-val { display: flex; align-items: baseline; gap: 5px; }
.metric-val .unit { font-size: 12px; font-weight: 600; color: var(--muted); }
.gauge-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.gauge { display: grid; justify-items: center; gap: 4px; padding: 4px 0 2px; position: relative; }
.gauge-svg { width: 122px; height: 122px; transform: rotate(-90deg); }
.gauge-track { fill: none; stroke: #0a1224; stroke-width: 11; }
.gauge-ring { fill: none; stroke-width: 11; stroke-linecap: round; transition: stroke-dashoffset 0.9s cubic-bezier(.22,.61,.36,1), stroke 0.3s ease; }
.gauge-center { position: absolute; top: 44px; text-align: center; }
.gauge-val { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.gauge-label { font-size: 9.5px; font-weight: 700; letter-spacing: 0.12em; color: var(--muted); }

/* Scoped file manager */
.fm-toolbar { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; margin-bottom: 9px; }
.fm-breadcrumbs { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-bottom: 9px; font-size: 12px; }
.fm-breadcrumbs button {
  height: 24px; padding: 0 7px; font-size: 11.5px; border-radius: 5px;
  background: transparent; border-color: transparent; color: var(--accent);
}
.fm-breadcrumbs button:hover { background: var(--bg-hover); border-color: transparent; }
.fm-breadcrumbs .sep { color: var(--dim); }
.fm-name { display: flex; align-items: center; gap: 7px; min-width: 0; }
.fm-icon { width: 18px; text-align: center; flex-shrink: 0; font-size: 13px; opacity: 0.9; }
.fm-name button.link {
  height: auto; padding: 0; border: 0; background: transparent; color: var(--text);
  font-weight: 500; text-align: left; justify-content: flex-start;
}
.fm-name button.link:hover { color: var(--accent); background: transparent; }
.fm-name button.link:disabled { color: var(--muted); opacity: 0.75; }
.fm-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.fm-editor { margin-top: 12px; border-top: 1px solid var(--border); padding-top: 10px; }
.code-shell { display: grid; grid-template-columns: 44px 1fr; border: 1px solid var(--border); border-radius: 9px; overflow: hidden; background: #070d19; }
.code-gutter {
  margin: 0; padding: 10px 8px; text-align: right; color: #475569; background: #060b16;
  border-right: 1px solid var(--border); font-size: 12px; line-height: 1.55; overflow: hidden;
  user-select: none; white-space: pre;
}
.code-area {
  margin: 0; padding: 10px 12px; border: 0; border-radius: 0; background: transparent;
  color: #e2e8f0; font-size: 12.5px; line-height: 1.55; resize: vertical; min-height: 290px;
  white-space: pre; overflow: auto;
}
.code-area.wrap { white-space: pre-wrap; }
.code-area:focus { box-shadow: none; border-color: transparent; }

/* Powerful terminal */
.term-shell { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: #040812; }
.term-head {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  padding: 7px 10px; background: #08101f; border-bottom: 1px solid var(--border);
}
.term-cwd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: #7dd3fc; }
.term-body {
  min-height: 260px; max-height: 390px; overflow: auto; padding: 10px 12px;
  color: #d1fae5; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.2px; line-height: 1.55; white-space: pre-wrap; word-break: break-word;
}
.term-body .term-cmdline { color: #e2e8f0; margin-top: 6px; }
.term-body .term-user { color: #34d399; }
.term-body .term-dir { color: #7dd3fc; }
.term-body .term-result { margin: 2px 0 0; background: transparent; border: 0; padding: 0; white-space: pre-wrap; color: inherit; }
.term-body .term-status { color: #64748b; font-size: 11px; }
.term-body .ansi-30 { color: #64748b; } .term-body .ansi-31 { color: #f87171; }
.term-body .ansi-32 { color: #4ade80; } .term-body .ansi-33 { color: #fbbf24; }
.term-body .ansi-34 { color: #60a5fa; } .term-body .ansi-35 { color: #c084fc; }
.term-body .ansi-36 { color: #22d3ee; } .term-body .ansi-37 { color: #e2e8f0; }
.term-body .ansi-90 { color: #475569; } .term-body .ansi-91 { color: #fca5a5; }
.term-body .ansi-92 { color: #86efac; } .term-body .ansi-93 { color: #fde68a; }
.term-body .ansi-94 { color: #93c5fd; } .term-body .ansi-95 { color: #d8b4fe; }
.term-body .ansi-96 { color: #67e8f9; } .term-body .ansi-97 { color: #f8fafc; }
.term-body .ansi-1 { font-weight: 700; }
.term-input-row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-top: 1px solid var(--border); background: #060c18; }
.term-prompt { color: #34d399; font-family: ui-monospace, monospace; font-weight: 700; }
.term-input-row input { flex: 1; border: 0; background: transparent; font-family: ui-monospace, monospace; height: 30px; }
.term-input-row input:focus { box-shadow: none; border-color: transparent; }

/* Live telemetry charts */
.live-dot {
  width: 8px; height: 8px; border-radius: 999px; background: var(--ok);
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55);
  animation: livePulse 1.8s ease-out infinite;
}
@keyframes livePulse {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
  70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}
.legend-item { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--muted); }
.legend-swatch { width: 10px; height: 10px; border-radius: 3px; }
.legend-swatch.cpu { background: #38bdf8; box-shadow: 0 0 8px rgba(56,189,248,.8); }
.legend-swatch.mem { background: #a78bfa; box-shadow: 0 0 8px rgba(167,139,250,.8); }
.chart-board { width: 100%; overflow: hidden; border-radius: 10px; background: linear-gradient(180deg, rgba(7,12,24,0.4), rgba(7,12,24,0.05)); }
.chart-board svg { width: 100%; height: 100%; display: block; }
.chart-grid-line { stroke: rgba(148, 163, 184, 0.14); stroke-width: 1; stroke-dasharray: 3 6; }
.chart-line { fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.chart-line.cpu { stroke: #38bdf8; filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.55)); }
.chart-line.mem { stroke: #a78bfa; stroke-width: 2; filter: drop-shadow(0 0 5px rgba(167, 139, 250, 0.4)); }
.chart-dot { stroke: #071020; stroke-width: 2; }
.chart-dot.cpu { fill: #38bdf8; }
.chart-dot.mem { fill: #a78bfa; }
.stat-card {
  position: relative; overflow: hidden;
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.stat-card:hover { transform: translateY(-2px); border-color: var(--border-strong); }
.stat-card::after {
  content: ''; position: absolute; inset: auto -30% -60% auto; width: 150px; height: 150px;
  background: radial-gradient(circle, rgba(56,189,248,0.16), transparent 65%);
  pointer-events: none;
}
.metric-val { display: flex; align-items: baseline; gap: 5px; }
.metric-val .unit { font-size: 12px; font-weight: 600; color: var(--muted); }
.gauge-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.gauge { display: grid; justify-items: center; gap: 4px; padding: 4px 0 2px; position: relative; }
.gauge-svg { width: 122px; height: 122px; transform: rotate(-90deg); }
.gauge-track { fill: none; stroke: #0a1224; stroke-width: 11; }
.gauge-ring { fill: none; stroke-width: 11; stroke-linecap: round; transition: stroke-dashoffset 0.9s cubic-bezier(.22,.61,.36,1), stroke 0.3s ease; }
.gauge-center { position: absolute; top: 44px; text-align: center; }
.gauge-val { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.gauge-label { font-size: 9.5px; font-weight: 700; letter-spacing: 0.12em; color: var(--muted); }

/* Scoped file manager */
.fm-toolbar { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; margin-bottom: 9px; }
.fm-breadcrumbs { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-bottom: 9px; font-size: 12px; }
.fm-breadcrumbs button {
  height: 24px; padding: 0 7px; font-size: 11.5px; border-radius: 5px;
  background: transparent; border-color: transparent; color: var(--accent);
}
.fm-breadcrumbs button:hover { background: var(--bg-hover); border-color: transparent; }
.fm-breadcrumbs .sep { color: var(--dim); }
.fm-name { display: flex; align-items: center; gap: 7px; min-width: 0; }
.fm-icon { width: 18px; text-align: center; flex-shrink: 0; font-size: 13px; opacity: 0.9; }
.fm-name button.link {
  height: auto; padding: 0; border: 0; background: transparent; color: var(--text);
  font-weight: 500; text-align: left; justify-content: flex-start;
}
.fm-name button.link:hover { color: var(--accent); background: transparent; }
.fm-name button.link:disabled { color: var(--muted); opacity: 0.75; }
.fm-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.fm-editor { margin-top: 12px; border-top: 1px solid var(--border); padding-top: 10px; }
.code-shell { display: grid; grid-template-columns: 44px 1fr; border: 1px solid var(--border); border-radius: 9px; overflow: hidden; background: #070d19; }
.code-gutter {
  margin: 0; padding: 10px 8px; text-align: right; color: #475569; background: #060b16;
  border-right: 1px solid var(--border); font-size: 12px; line-height: 1.55; overflow: hidden;
  user-select: none; white-space: pre;
}
.code-area {
  margin: 0; padding: 10px 12px; border: 0; border-radius: 0; background: transparent;
  color: #e2e8f0; font-size: 12.5px; line-height: 1.55; resize: vertical; min-height: 290px;
  white-space: pre; overflow: auto;
}
.code-area.wrap { white-space: pre-wrap; }
.code-area:focus { box-shadow: none; border-color: transparent; }

/* Powerful terminal */
.term-shell { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: #040812; }
.term-head {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  padding: 7px 10px; background: #08101f; border-bottom: 1px solid var(--border);
}
.term-cwd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: #7dd3fc; }
.term-body {
  min-height: 260px; max-height: 390px; overflow: auto; padding: 10px 12px;
  color: #d1fae5; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.2px; line-height: 1.55; white-space: pre-wrap; word-break: break-word;
}
.term-body .term-cmdline { color: #e2e8f0; margin-top: 6px; }
.term-body .term-user { color: #34d399; }
.term-body .term-dir { color: #7dd3fc; }
.term-body .term-result { margin: 2px 0 0; background: transparent; border: 0; padding: 0; white-space: pre-wrap; color: inherit; }
.term-body .term-status { color: #64748b; font-size: 11px; }
.term-body .ansi-30 { color: #64748b; } .term-body .ansi-31 { color: #f87171; }
.term-body .ansi-32 { color: #4ade80; } .term-body .ansi-33 { color: #fbbf24; }
.term-body .ansi-34 { color: #60a5fa; } .term-body .ansi-35 { color: #c084fc; }
.term-body .ansi-36 { color: #22d3ee; } .term-body .ansi-37 { color: #e2e8f0; }
.term-body .ansi-90 { color: #475569; } .term-body .ansi-91 { color: #fca5a5; }
.term-body .ansi-92 { color: #86efac; } .term-body .ansi-93 { color: #fde68a; }
.term-body .ansi-94 { color: #93c5fd; } .term-body .ansi-95 { color: #d8b4fe; }
.term-body .ansi-96 { color: #67e8f9; } .term-body .ansi-97 { color: #f8fafc; }
.term-body .ansi-1 { font-weight: 700; }
.term-input-row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-top: 1px solid var(--border); background: #060c18; }
.term-prompt { color: #34d399; font-family: ui-monospace, monospace; font-weight: 700; }
.term-input-row input { flex: 1; border: 0; background: transparent; font-family: ui-monospace, monospace; height: 30px; }
.term-input-row input:focus { box-shadow: none; border-color: transparent; }

@media (max-width: 960px) {
  .layout { grid-template-columns: 1fr; }
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    width: 270px;
    z-index: 9990;
    transform: translateX(-105%);
    transition: transform 0.2s ease;
  }
  .sidebar.open { transform: translateX(0); box-shadow: 16px 0 40px rgba(0,0,0,0.6); }
  .mobile-menu-btn { display: inline-flex; }
}
`

export const CLIENT_COMMON_JS = `
function esc(v) {
  return String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function toast(msg, kind = 'info') {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.remove(); }, 3800);
}
function openModal(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  document.getElementById('modal-backdrop').style.display = 'grid';
}
function closeModal() {
  const b = document.getElementById('modal-backdrop');
  if (b) b.style.display = 'none';
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
async function api(url, opts = {}) {
  const res = await fetch(url, { headers: { 'content-type': 'application/json', ...(opts.headers || {}) }, ...opts });
  const text = await res.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(data.message || ('Request failed: ' + res.status));
  return data;
}
function confirmDialog(title, message, onConfirm) {
  openModal(title,
    '<p style="margin-top:0;">' + esc(message) + '</p>' +
    '<div class="row" style="justify-content:flex-end;margin-top:16px;">' +
    '<button class="secondary" onclick="closeModal()">Cancel</button>' +
    '<button class="danger" id="confirm-yes-btn">Confirm</button></div>'
  );
  document.getElementById('confirm-yes-btn').onclick = async () => {
    closeModal();
    await onConfirm();
  };
}
function toggleSidebarMobile() {
  const sb = document.querySelector('.sidebar');
  if (sb) sb.classList.toggle('open');
}
`
