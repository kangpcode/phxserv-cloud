# PhoeniXServ Cloud (`phxserv-cloud`)

Monolith Modular Cloud Hosting Panel combining **cPanel + WHMCS + PhoeniXServ + aaPanel**, integrated with the PhoeniXServ Portal (`https://api-phxserv.pcode.my.id`).

> **Standalone Private Repository**: `phxserv-cloud` lives in its own independent Git repository and is excluded from the main `phoenixserv` desktop repository.

## Architecture

- **`src/core/`**: Auth (`scrypt` password hashing + signed `HttpOnly` HMAC-SHA256 cookies), atomic JSON store (`CloudStore`), Portal API client (`portalClient.ts`), `ModuleRegistry`, and tenant/path-safe HTTP utilities.
- **`src/modules/`**:
  - `telemetry`: Real-time CPU, RAM, load, uptime, and panel inventory counts (`GET /api/telemetry`).
  - `services`: PhoeniXServ runtime orchestration (Nginx, Caddy, Apache, PHP, MariaDB, Redis) + Portal software catalog sync (`GET /api/services`, `POST /api/services/sync`, `POST /api/services/:id/{start|stop|restart|install}`).
  - `hosting`: cPanel/aaPanel features — Website deployments with real Nginx/Caddy/Apache virtual host generation, Let's Encrypt SSL issuance/renewal, multi-engine databases, FTP accounts, sandboxed File Manager (traversal-safe), Cron job runner, and Firewall/WAF rules.
  - `billing`: WHMCS automation — Hosting plans, client/tenant accounts, order -> invoice generation, instant payment auto-provisioning, overdue lifecycle suspension, and support tickets.
  - `plugins`: aaPanel-style Plugin Marketplace with Portal license-tier gating (`free`, `pro`, `enterprise`), cloud snapshot backups, and Portal control actions (ping, license verification, activation request, heartbeat, update check).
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
