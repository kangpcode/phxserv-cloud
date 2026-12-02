# PhoeniXServ Cloud (`phxserv-cloud`)

Monolith Modular Cloud Hosting Panel combining **cPanel + WHMCS + PhoeniXServ + aaPanel**, integrated with the PhoeniXServ Portal (`https://api-phxserv.pcode.my.id`).

> **Standalone Private Repository**: `phxserv-cloud` lives in its own independent Git repository and is excluded from the main `phoenixserv` desktop repository.

## Architecture

- **`src/core/`**: Auth (`scrypt` password hashing + signed `HttpOnly` HMAC-SHA256 cookies), atomic JSON store (`CloudStore`), OS/System executor (`executor.ts` with `dry-run` vs `systemd` dual-mode), Portal API client (`portalClient.ts`), `ModuleRegistry`, and tenant/path-safe HTTP utilities.
- **`src/modules/`**:
  - `telemetry`: Real-time CPU, RAM, load, disk, and panel inventory counts (`GET /api/telemetry`).
  - `services`: PhoeniXServ runtime orchestration (Nginx, Caddy, Apache, PHP, MariaDB, Redis), host binary probe, service log viewer, config editor & Portal software catalog sync.
  - `hosting`: cPanel/aaPanel features — Website deployments with real Nginx/Caddy/Apache virtual host editor, OpenSSL/Let's Encrypt SSL certificates, One-Click App Deployer (WordPress/Laravel/Node/Python/Static), multi-engine databases, FTP accounts, sandboxed File Manager + rename, live Cron runner, and Firewall/WAF rules.
  - `dns-email`: Authoritative DNS zones & record manager with RFC-1035 BIND export + domain email mailbox accounts.
  - `billing`: WHMCS automation — Hosting plans CRUD, client/tenant accounts, disk usage recalculation, order -> invoice generation, instant payment & webhook auto-provisioning, printable HTML receipts, overdue lifecycle suspension, and support tickets.
  - `plugins`: aaPanel-style Plugin Marketplace with real tool execution (`execute`) and Portal license-tier gating (`free`, `pro`, `enterprise`), verified backup snapshots with download & restore, and Portal control actions.
  - `system-ops`: Live TCP listening port & host process monitor, Docker/container manager, and admin Web Console Terminal.
- **`src/app.ts` & `src/ui.ts`**: Auth-protected REST API + role-based web dashboards (`/login`, `/admin`, `/client`).

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://127.0.0.1:8888`.

Seeded defaults for local development (override via environment variables before production use):
- **Root Admin**: `rootadmin` / `phxcloud123` (`CLOUD_ADMIN_USER` / `CLOUD_ADMIN_PASS`)
- **Demo Client**: `client1` / `client123`

## Tests & Verification

```bash
npm test
npm run check
npm run build
```

## Docker Deployment

```bash
docker compose up -d --build
```

## Separate Private GitHub Repository Setup

This folder is initialized as an independent Git repository (`git init -b main`). To link and push it to your private GitHub repository:

```bash
cd phxserv-cloud
git remote add origin https://github.com/<your-org>/phxserv-cloud.git
git push -u origin main
```
