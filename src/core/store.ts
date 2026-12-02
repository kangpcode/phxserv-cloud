import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { dirname, resolve } from 'node:path'
import type { CloudEnv, CloudState, PanelMode } from '../types'
import { hashPassword, randomId } from './auth'

export function createSeedCloudState(env: CloudEnv = {}): CloudState {
  const now = new Date().toISOString()
  const adminUser = env.CLOUD_ADMIN_USER?.trim() || 'rootadmin'
  const adminPass = env.CLOUD_ADMIN_PASS?.trim() || 'phxcloud123'
  const nodeUuid = env.CLOUD_NODE_UUID?.trim() || randomId('node_', 8)
  const execMode = env.CLOUD_EXEC_MODE === 'systemd' ? 'systemd' : 'dry-run'
  const panelMode: PanelMode =
    env.CLOUD_MODE?.trim().toLowerCase() === 'individual' ? 'individual' : 'business'
  const isIndividual = panelMode === 'individual'
  const primaryTenantId = isIndividual ? 'ten_personal' : 'ten_demo'

  return {
    version: 2,
    panelSettings: {
      panelName: 'PhoeniXServ Cloud',
      hostname: os.hostname() || 'cloud-node-01.phxserv.local',
      panelVersion: '1.2.0',
      panelMode,
      setupCompleted: true,
      allowClientRegistration: !isIndividual,
      execMode,
      defaultWebServer: 'nginx',
      defaultPhpVersion: '8.3',
      wafEnabled: true,
      fail2banEnabled: true,
      autoSyncCatalog: true,
      autoAddNewVersions: true,
      autoUpdatePlugins: false,
      resellerDefaultCommissionPct: 15
    },
    portal: {
      apiUrl: (env.PHOENIXSERV_API_URL || 'https://portal-phxserv.vercel.app').replace(/\/+$/, ''),
      apiKey: env.PHOENIXSERV_API_KEY?.trim() || '',
      nodeUuid,
      licenseCode: env.CLOUD_LICENSE_KEY?.trim() || '',
      entitlement: {
        valid: false,
        plan: 'community',
        maxTenants: isIndividual ? 1 : 10,
        maxDomains: 25,
        proPluginsEnabled: false,
        whmcsBillingEnabled: !isIndividual
      }
    },
    users: isIndividual
      ? [
          {
            id: 'usr_admin',
            username: adminUser,
            email: 'admin@phxserv.local',
            fullName: 'Server Owner',
            passwordHash: hashPassword(adminPass),
            role: 'admin',
            active: true,
            createdAt: now
          }
        ]
      : [
          {
            id: 'usr_admin',
            username: adminUser,
            email: 'admin@phxserv.local',
            fullName: 'Root Administrator',
            passwordHash: hashPassword(adminPass),
            role: 'admin',
            active: true,
            createdAt: now
          },
          {
            id: 'usr_demo_reseller',
            username: 'reseller1',
            email: 'reseller1@example.com',
            fullName: 'Partner Cloud Reseller',
            company: 'Garuda Cloud Partners',
            passwordHash: hashPassword('reseller123'),
            role: 'reseller',
            resellerId: 'res_demo',
            active: true,
            createdAt: now
          },
          {
            id: 'usr_demo_client',
            username: 'client1',
            email: 'client1@example.com',
            fullName: 'Demo Client Studio',
            company: 'Nusantara Dev',
            passwordHash: hashPassword('client123'),
            role: 'client',
            tenantId: 'ten_demo',
            active: true,
            createdAt: now
          }
        ],
    resellers: isIndividual
      ? []
      : [
          {
            id: 'res_demo',
            userId: 'usr_demo_reseller',
            name: 'Garuda Cloud Partners',
            email: 'reseller1@example.com',
            company: 'Garuda Cloud Partners',
            brandName: 'GarudaHost Cloud',
            supportEmail: 'support@garudahost.test',
            nameservers: ['ns1.garudahost.test', 'ns2.garudahost.test'],
            maxClients: 25,
            maxSites: 100,
            maxDiskMb: 204800,
            maxBandwidthGb: 5000,
            commissionPct: 15,
            walletBalance: 120,
            status: 'active',
            createdAt: now,
            updatedAt: now
          }
        ],
    services: [
      {
        id: 'svc_nginx',
        app: 'nginx',
        displayName: 'Nginx Web Server',
        category: 'webserver',
        installedVersion: '1.27.4',
        availableVersions: [
          { version: '1.27.4', mVersion: '1.27', url: 'https://nginx.org/download/nginx-1.27.4.tar.gz' },
          { version: '1.26.3', mVersion: '1.26', url: 'https://nginx.org/download/nginx-1.26.3.tar.gz' }
        ],
        port: 80,
        status: 'running',
        autoStart: true,
        memoryMb: 42,
        pid: 1204,
        updatedAt: now
      },
      {
        id: 'svc_caddy',
        app: 'caddy',
        displayName: 'Caddy Server (Auto HTTPS)',
        category: 'webserver',
        installedVersion: '2.9.1',
        availableVersions: [
          { version: '2.9.1', mVersion: '2.9', url: 'https://github.com/caddyserver/caddy/releases/download/v2.9.1/caddy_2.9.1_linux_amd64.tar.gz' },
          { version: '2.8.4', mVersion: '2.8', url: 'https://github.com/caddyserver/caddy/releases/download/v2.8.4/caddy_2.8.4_linux_amd64.tar.gz' }
        ],
        port: 2019,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_apache',
        app: 'apache',
        displayName: 'Apache HTTPD',
        category: 'webserver',
        installedVersion: '2.4.63',
        availableVersions: [
          { version: '2.4.63', mVersion: '2.4', url: 'https://archive.apache.org/dist/httpd/httpd-2.4.63.tar.gz' },
          { version: '2.4.62', mVersion: '2.4', url: 'https://archive.apache.org/dist/httpd/httpd-2.4.62.tar.gz' }
        ],
        port: 8080,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_frankenphp',
        app: 'frankenphp',
        displayName: 'FrankenPHP App Server',
        category: 'webserver',
        installedVersion: '1.4.4',
        availableVersions: [
          { version: '1.4.4', mVersion: '1.4', url: 'https://github.com/dunglas/frankenphp/releases/download/v1.4.4/frankenphp-linux-x86_64' }
        ],
        port: 8090,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_php83',
        app: 'php',
        displayName: 'PHP-FPM Runtime',
        category: 'runtime',
        installedVersion: '8.3.17',
        availableVersions: [
          { version: '8.4.4', mVersion: '8.4', url: 'https://dl.static-php.dev/static-php-cli/bulk/php-8.4.4-fpm-linux-x86_64.tar.gz' },
          { version: '8.3.17', mVersion: '8.3', url: 'https://dl.static-php.dev/static-php-cli/bulk/php-8.3.17-fpm-linux-x86_64.tar.gz' },
          { version: '8.2.27', mVersion: '8.2', url: 'https://dl.static-php.dev/static-php-cli/bulk/php-8.2.27-fpm-linux-x86_64.tar.gz' },
          { version: '8.1.31', mVersion: '8.1', url: 'https://dl.static-php.dev/static-php-cli/bulk/php-8.1.31-fpm-linux-x86_64.tar.gz' }
        ],
        latestAvailableVersion: '8.4.4',
        updateAvailable: true,
        port: 9083,
        status: 'running',
        autoStart: true,
        memoryMb: 128,
        pid: 1348,
        updatedAt: now
      },
      {
        id: 'svc_nodejs',
        app: 'nodejs',
        displayName: 'Node.js LTS Runtime',
        category: 'runtime',
        installedVersion: '22.14.0',
        availableVersions: [
          { version: '22.14.0', mVersion: '22', url: 'https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz' },
          { version: '20.18.3', mVersion: '20', url: 'https://nodejs.org/dist/v20.18.3/node-v20.18.3-linux-x64.tar.xz' }
        ],
        port: 3000,
        status: 'running',
        autoStart: true,
        memoryMb: 64,
        pid: 1410,
        updatedAt: now
      },
      {
        id: 'svc_python',
        app: 'python',
        displayName: 'Python WSGI/ASGI',
        category: 'runtime',
        installedVersion: '3.13.2',
        availableVersions: [
          { version: '3.13.2', mVersion: '3.13', url: 'https://www.python.org/ftp/python/3.13.2/Python-3.13.2.tgz' },
          { version: '3.12.9', mVersion: '3.12', url: 'https://www.python.org/ftp/python/3.12.9/Python-3.12.9.tgz' }
        ],
        port: 8000,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_golang',
        app: 'golang',
        displayName: 'Go Toolchain',
        category: 'runtime',
        installedVersion: '1.24.0',
        availableVersions: [
          { version: '1.24.0', mVersion: '1.24', url: 'https://go.dev/dl/go1.24.0.linux-amd64.tar.gz' }
        ],
        port: 0,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_mysql',
        app: 'mysql',
        displayName: 'MySQL Server',
        category: 'database',
        installedVersion: '8.4.4',
        availableVersions: [
          { version: '8.4.4', mVersion: '8.4', url: 'https://dev.mysql.com/get/Downloads/MySQL-8.4/mysql-8.4.4-linux-glibc2.28-x86_64.tar.xz' }
        ],
        port: 3306,
        status: 'running',
        autoStart: true,
        memoryMb: 410,
        pid: 1502,
        updatedAt: now
      },
      {
        id: 'svc_mariadb',
        app: 'mariadb',
        displayName: 'MariaDB Server',
        category: 'database',
        installedVersion: '11.4.5',
        availableVersions: [
          { version: '11.4.5', mVersion: '11.4', url: 'https://dlm.mariadb.com/4029916/MariaDB/mariadb-11.4.5/bintar-linux-systemd-x86_64/mariadb-11.4.5-linux-systemd-x86_64.tar.gz' }
        ],
        port: 3307,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_postgresql',
        app: 'postgresql',
        displayName: 'PostgreSQL Server',
        category: 'database',
        installedVersion: '17.4',
        availableVersions: [
          { version: '17.4', mVersion: '17', url: 'https://ftp.postgresql.org/pub/source/v17.4/postgresql-17.4.tar.gz' }
        ],
        port: 5432,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_mongodb',
        app: 'mongodb',
        displayName: 'MongoDB Server',
        category: 'database',
        installedVersion: '8.0.5',
        availableVersions: [
          { version: '8.0.5', mVersion: '8.0', url: 'https://fastdl.mongodb.org/linux/mongodb-linux-x86_64-ubuntu2404-8.0.5.tgz' }
        ],
        port: 27017,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_redis',
        app: 'redis',
        displayName: 'Redis Cache',
        category: 'cache',
        installedVersion: '7.4.2',
        availableVersions: [
          { version: '7.4.2', mVersion: '7.4', url: 'https://github.com/redis/redis/archive/refs/tags/7.4.2.tar.gz' }
        ],
        port: 6379,
        status: 'running',
        autoStart: true,
        memoryMb: 36,
        pid: 1611,
        updatedAt: now
      },
      {
        id: 'svc_composer',
        app: 'composer',
        displayName: 'Composer Dependency Manager',
        category: 'tool',
        installedVersion: '2.8.6',
        availableVersions: [
          { version: '2.8.6', mVersion: '2.8', url: 'https://getcomposer.org/download/2.8.6/composer.phar' }
        ],
        port: 0,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      },
      {
        id: 'svc_cloudflared',
        app: 'cloudflare-tunnel',
        displayName: 'Cloudflare Zero-Trust Tunnel',
        category: 'tool',
        installedVersion: '2025.2.1',
        availableVersions: [
          { version: '2025.2.1', mVersion: '2025.2', url: 'https://github.com/cloudflare/cloudflared/releases/download/2025.2.1/cloudflared-linux-amd64' }
        ],
        port: 0,
        status: 'stopped',
        autoStart: false,
        memoryMb: 0,
        updatedAt: now
      }
    ],
    plans: isIndividual
      ? []
      : [
          {
            id: 'plan_starter',
            name: 'Starter Cloud',
            slug: 'starter',
            priceMonthly: 5,
            currency: 'USD',
            diskQuotaMb: 10240,
            bandwidthGb: 500,
            maxSites: 3,
            maxDatabases: 3,
            maxFtp: 3,
            allowSsl: true,
            allowCron: true,
            active: true
          },
          {
            id: 'plan_business',
            name: 'Business NVMe',
            slug: 'business',
            priceMonthly: 15,
            currency: 'USD',
            diskQuotaMb: 51200,
            bandwidthGb: 2000,
            maxSites: 20,
            maxDatabases: 20,
            maxFtp: 20,
            allowSsl: true,
            allowCron: true,
            active: true
          },
          {
            id: 'plan_agency',
            name: 'Agency Dedicated',
            slug: 'agency',
            priceMonthly: 45,
            currency: 'USD',
            diskQuotaMb: 204800,
            bandwidthGb: 10000,
            maxSites: 100,
            maxDatabases: 100,
            maxFtp: 100,
            allowSsl: true,
            allowCron: true,
            active: true
          }
        ],
    tenants: isIndividual
      ? [
          {
            id: 'ten_personal',
            name: 'Personal Server',
            email: 'admin@phxserv.local',
            company: 'Self-Hosted Node',
            planId: 'personal_unlimited',
            userId: 'usr_admin',
            status: 'active',
            diskUsedMb: 0,
            bandwidthUsedGb: 0,
            walletBalance: 0,
            createdAt: now,
            updatedAt: now
          }
        ]
      : [
          {
            id: 'ten_demo',
            name: 'Demo Client Studio',
            email: 'client1@example.com',
            company: 'Nusantara Dev',
            planId: 'plan_business',
            userId: 'usr_demo_client',
            status: 'active',
            diskUsedMb: 640,
            bandwidthUsedGb: 18,
            walletBalance: 50,
            createdAt: now,
            updatedAt: now
          }
        ],
    sites: [
      {
        id: 'site_demo',
        tenantId: primaryTenantId,
        domain: isIndividual ? 'app.myserver.local' : 'app.demo-client.test',
        aliases: [isIndividual ? 'www.app.myserver.local' : 'www.app.demo-client.test'],
        webServer: 'nginx',
        phpVersion: '8.3',
        runtimeType: 'php',
        docRoot: `${primaryTenantId}/${isIndividual ? 'app.myserver.local' : 'app.demo-client.test'}/public`,
        sslEnabled: true,
        forceHttps: true,
        sslIssuer: 'letsencrypt',
        sslExpiresAt: new Date(Date.now() + 85 * 86400000).toISOString(),
        status: 'active',
        createdAt: now,
        updatedAt: now
      }
    ],
    databases: [
      {
        id: 'db_demo',
        tenantId: primaryTenantId,
        engine: 'mysql',
        name: `${primaryTenantId}_app`,
        username: `${primaryTenantId}_user`,
        passwordMasked: '••••••••••••',
        host: '127.0.0.1',
        port: 3306,
        sizeMb: 24,
        status: 'active',
        createdAt: now
      }
    ],
    ftpAccounts: [
      {
        id: 'ftp_demo',
        tenantId: primaryTenantId,
        username: 'ftp_demo',
        passwordHash: hashPassword('demo-ftp-pass'),
        homeDir: `${primaryTenantId}/${isIndividual ? 'app.myserver.local' : 'app.demo-client.test'}`,
        quotaMb: 5120,
        status: 'active',
        createdAt: now
      }
    ],
    cronJobs: [
      {
        id: 'cron_demo',
        tenantId: primaryTenantId,
        name: 'Laravel Queue & Scheduler',
        schedule: '* * * * *',
        command: 'php artisan schedule:run',
        enabled: true,
        lastRunAt: now,
        lastStatus: 'ok',
        createdAt: now
      }
    ],
    firewallRules: [
      { id: 'fw_22', port: '22', protocol: 'tcp', action: 'allow', source: '0.0.0.0/0', comment: 'SSH', enabled: true, createdAt: now },
      { id: 'fw_80', port: '80', protocol: 'tcp', action: 'allow', source: '0.0.0.0/0', comment: 'HTTP', enabled: true, createdAt: now },
      { id: 'fw_443', port: '443', protocol: 'tcp', action: 'allow', source: '0.0.0.0/0', comment: 'HTTPS', enabled: true, createdAt: now },
      { id: 'fw_8888', port: '8888', protocol: 'tcp', action: 'allow', source: '0.0.0.0/0', comment: 'PhoeniXServ Cloud Panel', enabled: true, createdAt: now }
    ],
    dnsZones: [
      {
        id: 'dns_demo',
        tenantId: primaryTenantId,
        domain: isIndividual ? 'myserver.local' : 'demo-client.test',
        nameservers: ['ns1.phxserv.cloud', 'ns2.phxserv.cloud'],
        records: [
          { id: 'rec_a_root', type: 'A', name: '@', value: '127.0.0.1', ttl: 300 },
          { id: 'rec_a_app', type: 'A', name: 'app', value: '127.0.0.1', ttl: 300 },
          { id: 'rec_mx', type: 'MX', name: '@', value: isIndividual ? 'mail.myserver.local' : 'mail.demo-client.test', ttl: 3600, priority: 10 },
          { id: 'rec_spf', type: 'TXT', name: '@', value: 'v=spf1 mx a ~all', ttl: 3600 }
        ],
        createdAt: now,
        updatedAt: now
      }
    ],
    emailAccounts: [
      {
        id: 'mail_demo',
        tenantId: primaryTenantId,
        domain: isIndividual ? 'myserver.local' : 'demo-client.test',
        address: isIndividual ? 'admin@myserver.local' : 'admin@demo-client.test',
        passwordHash: hashPassword('mail12345'),
        quotaMb: 1024,
        status: 'active',
        createdAt: now
      }
    ],
    containers: [
      {
        id: 'cnt_redis_edge',
        name: 'phx-edge-cache',
        image: 'redis:7-alpine',
        ports: '127.0.0.1:6380->6379/tcp',
        status: 'exited',
        runtime: 'sandbox',
        createdAt: now
      }
    ],
    orders: isIndividual
      ? []
      : [
          {
            id: 'ord_demo',
            tenantId: 'ten_demo',
            planId: 'plan_business',
            domain: 'app.demo-client.test',
            billingCycle: 'monthly',
            amount: 15,
            currency: 'USD',
            status: 'active',
            invoiceId: 'inv_demo_1',
            createdAt: now
          }
        ],
    invoices: isIndividual
      ? []
      : [
          {
            id: 'inv_demo_1',
            number: 'INV-2026-0001',
            tenantId: 'ten_demo',
            orderId: 'ord_demo',
            description: 'Business NVMe Hosting — app.demo-client.test (Monthly)',
            amount: 15,
            tax: 0,
            total: 15,
            currency: 'USD',
            status: 'paid',
            dueDate: now,
            paidAt: now,
            paymentMethod: 'Portal Wallet',
            createdAt: now
          }
        ],
    tickets: isIndividual
      ? []
      : [
          {
            id: 'tkt_demo_1',
            tenantId: 'ten_demo',
            subject: 'Selamat datang di PhoeniXServ Cloud',
            department: 'Technical',
            priority: 'low',
            status: 'answered',
            messages: [
              {
                sender: adminUser,
                role: 'admin',
                body: 'Akun hosting dan website app.demo-client.test Anda sudah aktif dengan SSL otomatis.',
                createdAt: now
              }
            ],
            createdAt: now,
            updatedAt: now
          }
        ],
    promoCodes: isIndividual
      ? []
      : [
          {
            id: 'prm_welcome',
            code: 'WELCOME20',
            discountPct: 20,
            maxUses: 100,
            usedCount: 0,
            active: true,
            createdAt: now
          }
        ],
    kbArticles: [
      {
        id: 'kb_ssl',
        title: 'Cara Mengaktifkan Auto-SSL & Force HTTPS pada Website',
        category: 'Web & SSL',
        summary: 'Panduan menerbitkan sertifikat SSL Let\'s Encrypt / PhoeniXServ CA dalam satu klik.',
        content:
          'Buka menu Websites & SSL, klik tombol SSL pada domain Anda, pilih issuer Let\'s Encrypt, dan aktifkan Force HTTPS. Pastikan DNS A record domain sudah mengarah ke IP server.',
        published: true,
        updatedAt: now
      },
      {
        id: 'kb_dns',
        title: 'Konfigurasi Nameserver & DNS Records (A, CNAME, MX, SPF)',
        category: 'DNS & Email',
        summary: 'Menyiapkan authoritative DNS zone dan record SPF/MX untuk email domain.',
        content:
          'Gunakan menu DNS Zones untuk menambahkan domain. Panel otomatis membuat A record, CNAME www, MX mail, dan TXT SPF. Anda juga dapat mengekspor zone file format BIND RFC-1035.',
        published: true,
        updatedAt: now
      },
      {
        id: 'kb_portal',
        title: 'Sinkronisasi Plugin & Runtime via PhoeniXServ Portal API',
        category: 'Portal & Plugins',
        summary: 'Menghubungkan node ke portal-phxserv.vercel.app untuk auto-sync plugin dan versi runtime.',
        content:
          'Masukkan API Key dan License Code pada menu Portal & Settings, lalu klik Auto-Sync. Panel akan mendeteksi versi PHP, Nginx, Caddy, dan katalog plugin terbaru langsung dari Portal API.',
        published: true,
        updatedAt: now
      }
    ],
    announcements: [
      {
        id: 'ann_welcome',
        title: isIndividual
          ? 'PhoeniXServ Cloud Individual Server Edition Aktif'
          : 'PhoeniXServ Cloud Business Hosting Platform Ready',
        level: 'info',
        body: isIndividual
          ? 'Panel berjalan dalam mode Individual Server tanpa modul billing/WHMCS — fokus penuh pada manajemen server, website, runtime, dan plugin.'
          : 'Portal WHMCS Billing, Client Area, Reseller Partner Hub, dan Plugin Auto-Sync aktif dan siap digunakan.',
        published: true,
        createdAt: now
      }
    ],
    plugins: [
      {
        id: 'cp-phpmyadmin',
        slug: 'phpmyadmin',
        name: 'phpMyAdmin Web Console',
        category: 'database',
        version: '5.2.2',
        tier: 'free',
        description: 'One-click web SQL administration for tenant MySQL and MariaDB databases.',
        installed: true,
        enabled: true,
        config: { port: 8088, allowRoot: false },
        installedAt: now
      },
      {
        id: 'cp-fail2ban',
        slug: 'fail2ban-shield',
        name: 'Fail2Ban Intrusion Guard',
        category: 'security',
        version: '1.2.0',
        tier: 'free',
        description: 'Automated SSH, FTP, and panel brute-force jail management.',
        installed: true,
        enabled: true,
        config: { maxRetry: 5, banMinutes: 60 },
        installedAt: now
      },
      {
        id: 'cp-nginx-waf',
        slug: 'nginx-waf',
        name: 'Nginx WAF & Rate Shield',
        category: 'security',
        version: '2.4.0',
        tier: 'pro',
        description: 'OWASP ruleset, CC/DDoS rate limiting, and real-time IP blocking.',
        installed: false,
        enabled: false,
        config: { rateLimitRps: 50 }
      },
      {
        id: 'cp-s3-backup',
        slug: 's3-backup',
        name: 'S3 & R2 Auto Backup',
        category: 'backup',
        version: '1.5.0',
        tier: 'pro',
        description: 'Encrypted incremental snapshots to Cloudflare R2 or AWS S3.',
        installed: false,
        enabled: false,
        config: { bucket: '', endpoint: '' }
      },
      {
        id: 'cp-uptime-probe',
        slug: 'uptime-probe',
        name: 'Realtime Uptime & Resource Probe',
        category: 'monitoring',
        version: '1.1.0',
        tier: 'free',
        description: 'HTTP/TCP health checks, service probes, and Portal telemetry heartbeat.',
        installed: true,
        enabled: true,
        config: { intervalSec: 60, pingPortalOnCheck: true },
        installedAt: now
      },
      {
        id: 'cp-redis-commander',
        slug: 'redis-commander',
        name: 'Redis Insight Bridge',
        category: 'database',
        version: '1.8.0',
        tier: 'free',
        source: 'builtin',
        description: 'Inspect Redis keys, memory stats, and cache binding for cloud apps.',
        installed: false,
        enabled: false,
        config: { host: '127.0.0.1', port: 6379 }
      },
      {
        id: 'cp-php-opcache',
        slug: 'php-opcache-tuner',
        name: 'PHP OPcache & JIT Tuner',
        category: 'performance',
        version: '1.3.0',
        tier: 'free',
        source: 'builtin',
        description: 'Optimize PHP-FPM OPcache memory, JIT buffer, and worker pools automatically.',
        installed: false,
        enabled: false,
        config: { memoryMb: 256, jitBufferMb: 64, validateTimestamps: true }
      },
      {
        id: 'cp-letsencrypt-dns',
        slug: 'letsencrypt-wildcard',
        name: 'Wildcard SSL & DNS-01 Automator',
        category: 'security',
        version: '1.4.2',
        tier: 'free',
        source: 'builtin',
        description: 'Automated wildcard SSL renewal and DNS-01 TXT challenge verification across zones.',
        installed: false,
        enabled: false,
        config: { autoRenewDays: 30, challengeType: 'dns-01' }
      },
      {
        id: 'cp-log-analyzer',
        slug: 'access-log-analyzer',
        name: 'Traffic & Slow Query Analyzer',
        category: 'monitoring',
        version: '2.0.1',
        tier: 'pro',
        source: 'builtin',
        description: 'Real-time HTTP 4xx/5xx anomaly breakdown, top IPs, and slow SQL inspection.',
        installed: false,
        enabled: false,
        config: { topIpsLimit: 25, alert5xxThreshold: 50 }
      }
    ],
    backups: [
      {
        id: 'bkp_init',
        scope: 'full',
        label: 'Initial System Snapshot',
        sizeKb: 124,
        status: 'completed',
        createdAt: now
      }
    ],
    auditLogs: []
  }
}

export class CloudStore {
  private state: CloudState | null = null

  constructor(
    private readonly filePath: string | null,
    private readonly env: CloudEnv
  ) {}

  load(): CloudState {
    if (this.state) return this.state
    const seeded = createSeedCloudState(this.env)
    if (this.filePath && existsSync(this.filePath)) {
      try {
        const loaded = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<CloudState>
        this.state = {
          ...seeded,
          ...loaded,
          panelSettings: {
            ...seeded.panelSettings,
            ...(loaded.panelSettings || {}),
            panelMode:
              loaded.panelSettings?.panelMode === 'individual' || loaded.panelSettings?.panelMode === 'business'
                ? loaded.panelSettings.panelMode
                : seeded.panelSettings.panelMode,
            setupCompleted:
              typeof loaded.panelSettings?.setupCompleted === 'boolean'
                ? loaded.panelSettings.setupCompleted
                : true
          },
          portal: { ...seeded.portal, ...(loaded.portal || {}) },
          resellers: Array.isArray(loaded.resellers) ? loaded.resellers : seeded.resellers,
          promoCodes: Array.isArray(loaded.promoCodes) ? loaded.promoCodes : seeded.promoCodes,
          kbArticles: Array.isArray(loaded.kbArticles) ? loaded.kbArticles : seeded.kbArticles,
          announcements: Array.isArray(loaded.announcements) ? loaded.announcements : seeded.announcements,
          dnsZones: Array.isArray(loaded.dnsZones) ? loaded.dnsZones : seeded.dnsZones,
          emailAccounts: Array.isArray(loaded.emailAccounts)
            ? loaded.emailAccounts
            : seeded.emailAccounts,
          containers: Array.isArray(loaded.containers) ? loaded.containers : seeded.containers
        }
        return this.state
      } catch {
        // Re-seed if corrupted
      }
    }
    this.state = seeded
    this.saveSync()
    return this.state
  }

  async save(): Promise<void> {
    this.saveSync()
  }

  private saveSync(): void {
    if (!this.filePath || !this.state) return
    const dir = dirname(this.filePath)
    mkdirSync(dir, { recursive: true })
    const tmp = `${this.filePath}.tmp`
    writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8')
    renameSync(tmp, this.filePath)
  }

  reset(next: CloudState): void {
    this.state = next
    this.saveSync()
  }
}

export function resolveWorkspaceRoot(env: CloudEnv): string {
  return resolve(env.CLOUD_WORKSPACE_ROOT || './sandbox')
}
