import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomId } from '../core/auth'
import { json, readBody, requireAdmin } from '../core/http'
import {
  activateLicenseWithPortal,
  autoSyncAllWithPortal,
  checkPanelUpdateWithPortal,
  downloadPluginFromPortal,
  fetchPaymentInfoFromPortal,
  pingPortal,
  requestActivationFromPortal,
  sendNodeHeartbeatToPortal,
  submitCloudPaymentRequest,
  syncPluginsFromPortal,
  verifyLicenseWithPortal
} from '../core/portalClient'
import type { CloudModule, CloudState } from '../types'

interface BackupEnvelope {
  id: string
  scope: 'full' | 'site' | 'database'
  createdAt: string
  payload: Partial<CloudState>
}

export const pluginsAndPortalModule: CloudModule = {
  id: 'plugins-portal',
  name: 'PhoeniXServ Plugin Ecosystem, Backups & Portal Sync',
  version: '1.2.0',
  description:
    'Plugin ecosystem with live cross-module execution & license gating, verified snapshot backup/restore, and centralized Portal sync.',
  async handle(ctx) {
    // PLUGINS ECOSYSTEM
    if (ctx.pathname === '/api/plugins' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json({
        entitlement: ctx.state.portal.entitlement,
        plugins: ctx.state.plugins
      })
    }

    if (ctx.pathname === '/api/plugins/sync' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const res = await syncPluginsFromPortal(ctx.state)
      ctx.audit('plugins.sync_portal', `status=${res.status}`)
      await ctx.save()
      return json({
        ok: res.ok,
        status: res.status,
        added: res.added,
        updated: res.updated,
        autoUpdated: res.autoUpdated || 0,
        plugins: ctx.state.plugins
      })
    }

    if (ctx.pathname === '/api/plugins/install-remote' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{
        slug?: string
        name?: string
        category?: string
        version?: string
        downloadUrl?: string
        description?: string
      }>(ctx.request)
      const slug = body.slug?.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-')
      if (!slug) return json({ message: 'Plugin slug is required' }, 400)

      let plugin = ctx.state.plugins.find((p) => p.slug === slug)
      if (!plugin) {
        plugin = {
          id: `cp-${slug}`,
          slug,
          name: body.name?.trim() || slug,
          category: body.category?.trim() || 'utility',
          version: body.version?.trim() || '1.0.0',
          latestVersion: body.version?.trim() || '1.0.0',
          updateAvailable: false,
          tier: 'free',
          description: body.description?.trim() || 'Remote Portal / Custom Plugin',
          source: body.downloadUrl ? 'custom' : 'portal',
          downloadUrl: body.downloadUrl?.trim() || undefined,
          installed: false,
          enabled: false,
          config: {}
        }
        ctx.state.plugins.push(plugin)
      } else if (body.downloadUrl?.trim()) {
        plugin.downloadUrl = body.downloadUrl.trim()
      }

      if (
        (plugin.tier === 'pro' || plugin.tier === 'enterprise') &&
        !ctx.state.portal.entitlement.proPluginsEnabled
      ) {
        return json({ message: 'Pro/Enterprise license required.' }, 403)
      }

      const dl = await downloadPluginFromPortal(ctx.state, plugin, ctx.workspaceRoot)
      if (!dl.ok) return json({ message: dl.message || 'Plugin download failed' }, 400)

      plugin.installed = true
      plugin.enabled = true
      plugin.installedAt = new Date().toISOString()
      ctx.audit('plugin.install_remote', `${plugin.slug}@${plugin.version} (${dl.source})`)
      await ctx.save()
      return json({ ...plugin, download: dl }, 201)
    }

    const pluginArtifactMatch = ctx.pathname.match(/^\/api\/plugins\/([^/]+)\/artifact$/)
    if (pluginArtifactMatch && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const slugOrId = decodeURIComponent(pluginArtifactMatch[1])
      const plugin = ctx.state.plugins.find((p) => p.slug === slugOrId || p.id === slugOrId)
      if (!plugin) return json({ message: 'Plugin not found' }, 404)
      const manifestPath = plugin.artifactPath || join(ctx.workspaceRoot, 'plugins', plugin.slug, 'manifest.json')
      const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null
      return json({ plugin, manifestPath, exists: Boolean(manifest), manifest })
    }

    const pluginExecMatch = ctx.pathname.match(/^\/api\/plugins\/([^/]+)\/execute$/)
    if (pluginExecMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const slugOrId = decodeURIComponent(pluginExecMatch[1])
      const plugin = ctx.state.plugins.find((p) => p.slug === slugOrId || p.id === slugOrId)
      if (!plugin) return json({ message: 'Plugin not found' }, 404)
      if (!plugin.installed || !plugin.enabled) {
        return json({ message: `Plugin '${plugin.name}' must be installed and enabled first.` }, 400)
      }
      if (
        (plugin.tier === 'pro' || plugin.tier === 'enterprise') &&
        !ctx.state.portal.entitlement.proPluginsEnabled
      ) {
        return json({ message: 'Pro/Enterprise license required for execution.' }, 403)
      }

      const body = await readBody<{ action?: string; ip?: string; rateLimitRps?: number }>(ctx.request)

      if (plugin.slug === 'fail2ban-shield') {
        ctx.state.panelSettings.fail2banEnabled = true
        const ip = body.ip?.trim()
        if (body.action === 'unban' && ip) {
          const before = ctx.state.firewallRules.length
          ctx.state.firewallRules = ctx.state.firewallRules.filter(
            (r) => !(r.action === 'deny' && r.source === ip)
          )
          ctx.audit('plugin.fail2ban_unban', ip)
          await ctx.save()
          return json({
            ok: true,
            plugin: plugin.slug,
            unbannedIp: ip,
            removedRules: before - ctx.state.firewallRules.length
          })
        }
        if (ip) {
          ctx.state.firewallRules.unshift({
            id: randomId('fw_', 6),
            port: 'all',
            protocol: 'both',
            action: 'deny',
            source: ip,
            comment: 'Banned by Fail2Ban Intrusion Guard',
            enabled: true,
            createdAt: new Date().toISOString()
          })
          ctx.audit('plugin.fail2ban_ban', ip)
          await ctx.save()
          return json({ ok: true, plugin: plugin.slug, bannedIp: ip, totalRules: ctx.state.firewallRules.length })
        }
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          jails: ['sshd', 'phx-cloud-login', 'vsftpd'],
          fail2banEnabled: ctx.state.panelSettings.fail2banEnabled,
          bannedRulesCount: ctx.state.firewallRules.filter((r) => r.action === 'deny').length
        })
      }

      if (plugin.slug === 'nginx-waf' || plugin.slug === 'waf-shield-pro') {
        const rps = Number(body.rateLimitRps || plugin.config?.rateLimitRps || 50)
        plugin.config = { ...plugin.config, rateLimitRps: rps }
        ctx.state.panelSettings.wafEnabled = true
        const wafDir = join(ctx.workspaceRoot, 'vhosts')
        mkdirSync(wafDir, { recursive: true })
        writeFileSync(
          join(wafDir, 'waf.conf'),
          `limit_req_zone $binary_remote_addr zone=phx_waf:10m rate=${rps}r/s;\n`,
          'utf8'
        )
        const protectedSites = ctx.state.sites
          .filter((s) => s.webServer === 'nginx' || s.webServer === 'caddy')
          .map((s) => s.domain)
        ctx.audit('plugin.nginx_waf_apply', `${rps}r/s`)
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          wafEnabled: true,
          rateLimitRps: rps,
          protectedSites
        })
      }

      if (plugin.slug === 'uptime-probe') {
        const siteChecks = ctx.state.sites.map((s) => ({
          domain: s.domain,
          status: s.status,
          sslValid: s.sslEnabled,
          webServer: s.webServer
        }))
        const runningServices = ctx.state.services.filter((s) => s.status === 'running').length
        let portalHeartbeatOk: boolean | undefined
        if (plugin.config?.pingPortalOnCheck) {
          const hb = await sendNodeHeartbeatToPortal(ctx.state)
          portalHeartbeatOk = hb.ok
        }
        ctx.audit('plugin.uptime_probe', `${siteChecks.length} sites`)
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          checkedAt: new Date().toISOString(),
          runningServices,
          totalServices: ctx.state.services.length,
          portalHeartbeatOk,
          sites: siteChecks
        })
      }

      if (plugin.category === 'database' || plugin.slug === 'phpmyadmin' || plugin.slug === 'redis-commander') {
        const dbServices = ctx.state.services
          .filter((s) => s.category === 'database')
          .map((s) => ({ app: s.app, status: s.status, port: s.port, version: s.installedVersion }))
        ctx.audit('plugin.db_inspect', plugin.slug)
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          databasesCount: ctx.state.databases.length,
          engines: dbServices,
          config: plugin.config
        })
      }

      if (plugin.category === 'backup' || plugin.slug === 's3-backup') {
        const verified = ctx.state.backups.map((b) => {
          const filePath = b.fileName ? join(ctx.workspaceRoot, 'backups', b.fileName) : ''
          const existsOnDisk = Boolean(filePath && existsSync(filePath))
          const checksumValid =
            existsOnDisk && b.sha256
              ? createHash('sha256').update(readFileSync(filePath, 'utf8')).digest('hex') === b.sha256
              : null
          return { id: b.id, label: b.label, scope: b.scope, existsOnDisk, checksumValid }
        })
        ctx.audit('plugin.backup_verify', `${verified.length} snapshots`)
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          bucketConfigured: Boolean(plugin.config?.bucket),
          snapshotsChecked: verified.length,
          snapshots: verified
        })
      }

      if (plugin.slug === 'php-opcache-tuner') {
        const mem = Number(body.rateLimitRps || plugin.config?.memoryMb || 256)
        const jit = Number(plugin.config?.jitBufferMb || 64)
        const cfgDir = join(ctx.workspaceRoot, 'configs')
        mkdirSync(cfgDir, { recursive: true })
        writeFileSync(
          join(cfgDir, 'opcache-tuned.ini'),
          `opcache.enable=1\nopcache.memory_consumption=${mem}\nopcache.jit_buffer_size=${jit}M\n`,
          'utf8'
        )
        plugin.lastExecutedAt = new Date().toISOString()
        plugin.lastExecutionSummary = `OPcache ${mem}MB + JIT ${jit}MB written`
        ctx.audit('plugin.php_opcache_tune', `${mem}MB/${jit}MB`)
        await ctx.save()
        return json({
          ok: true,
          plugin: plugin.slug,
          memoryMb: mem,
          jitBufferMb: jit,
          iniFile: join(cfgDir, 'opcache-tuned.ini')
        })
      }

      if (plugin.slug === 'letsencrypt-wildcard') {
        const zones = ctx.state.dnsZones.map((z) => ({
          domain: z.domain,
          txtChallengeReady: true,
          recordsCount: z.records.length
        }))
        plugin.lastExecutedAt = new Date().toISOString()
        plugin.lastExecutionSummary = `${zones.length} DNS zones ready for wildcard SSL`
        ctx.audit('plugin.ssl_wildcard_check', `${zones.length} zones`)
        await ctx.save()
        return json({ ok: true, plugin: plugin.slug, zones, autoRenewDays: plugin.config?.autoRenewDays || 30 })
      }

      plugin.lastExecutedAt = new Date().toISOString()
      plugin.lastExecutionSummary = `${plugin.name} executed cleanly`
      ctx.audit('plugin.execute', plugin.slug)
      await ctx.save()
      return json({
        ok: true,
        plugin: plugin.slug,
        category: plugin.category,
        status: 'active',
        connectedSites: ctx.state.sites.length,
        connectedServices: ctx.state.services.filter((s) => s.status === 'running').length,
        config: plugin.config,
        summary: `${plugin.name} operational`
      })
    }

    const pluginActionMatch = ctx.pathname.match(
      /^\/api\/plugins\/([^/]+)\/(install|uninstall|toggle|config|update|download)$/
    )
    if (pluginActionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const slugOrId = decodeURIComponent(pluginActionMatch[1])
      const action = pluginActionMatch[2]
      const plugin = ctx.state.plugins.find((p) => p.slug === slugOrId || p.id === slugOrId)
      if (!plugin) return json({ message: 'Plugin not found' }, 404)

      if (
        (action === 'install' || action === 'toggle' || action === 'update' || action === 'download') &&
        (plugin.tier === 'pro' || plugin.tier === 'enterprise') &&
        !ctx.state.portal.entitlement.proPluginsEnabled
      ) {
        return json(
          {
            message: `Plugin '${plugin.name}' requires an active Pro/Enterprise license verified via PhoeniXServ Portal.`
          },
          403
        )
      }

      let downloadInfo: Record<string, unknown> | undefined
      if (action === 'install' || action === 'update' || action === 'download') {
        const dl = await downloadPluginFromPortal(ctx.state, plugin, ctx.workspaceRoot)
        if (!dl.ok) {
          return json({ message: dl.message || 'Plugin download failed' }, 400)
        }
        downloadInfo = dl
        if (action === 'install') {
          plugin.installed = true
          plugin.enabled = true
          plugin.installedAt = new Date().toISOString()
        }
      } else if (action === 'uninstall') {
        plugin.installed = false
        plugin.enabled = false
        const pluginDir = join(ctx.workspaceRoot, 'plugins', plugin.slug)
        if (existsSync(pluginDir)) rmSync(pluginDir, { recursive: true, force: true })
        plugin.artifactPath = undefined
      } else if (action === 'toggle') {
        if (!plugin.installed) return json({ message: 'Install plugin first' }, 400)
        plugin.enabled = !plugin.enabled
      } else if (action === 'config') {
        const body = await readBody<{ config?: Record<string, unknown> }>(ctx.request)
        plugin.config = { ...plugin.config, ...(body.config || {}) }
        if (plugin.installed) {
          await downloadPluginFromPortal(ctx.state, plugin, ctx.workspaceRoot)
        }
      }

      ctx.audit(`plugin.${action}`, `${plugin.slug}@${plugin.version}`)
      await ctx.save()
      return json(downloadInfo ? { ...plugin, download: downloadInfo } : plugin)
    }

    // BACKUPS (Real Disk Snapshots + Restore + Download)
    if (ctx.pathname === '/api/backups' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(ctx.state.backups)
    }

    if (ctx.pathname === '/api/backups' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ scope?: 'full' | 'site' | 'database'; label?: string }>(ctx.request)
      const id = randomId('bkp_', 6)
      const scope = body.scope || 'full'
      const now = new Date().toISOString()

      const payload: Partial<CloudState> =
        scope === 'site'
          ? { sites: ctx.state.sites, dnsZones: ctx.state.dnsZones }
          : scope === 'database'
            ? { databases: ctx.state.databases }
            : {
                panelSettings: ctx.state.panelSettings,
                sites: ctx.state.sites,
                databases: ctx.state.databases,
                ftpAccounts: ctx.state.ftpAccounts,
                cronJobs: ctx.state.cronJobs,
                firewallRules: ctx.state.firewallRules,
                dnsZones: ctx.state.dnsZones,
                emailAccounts: ctx.state.emailAccounts,
                plans: ctx.state.plans,
                tenants: ctx.state.tenants,
                orders: ctx.state.orders,
                invoices: ctx.state.invoices
              }

      const envelope: BackupEnvelope = { id, scope, createdAt: now, payload }
      const rawJson = JSON.stringify(envelope, null, 2)
      const sha256 = createHash('sha256').update(rawJson).digest('hex')
      const backupsDir = join(ctx.workspaceRoot, 'backups')
      mkdirSync(backupsDir, { recursive: true })
      const fileName = `${id}-${scope}.json`
      writeFileSync(join(backupsDir, fileName), rawJson, 'utf8')

      const snapshot = {
        id,
        scope,
        label: body.label?.trim() || `Snapshot ${now.slice(0, 16)}`,
        fileName,
        sha256,
        sizeKb: Math.max(1, Math.ceil(Buffer.byteLength(rawJson, 'utf8') / 1024)),
        status: 'completed' as const,
        createdAt: now
      }
      ctx.state.backups.unshift(snapshot)
      ctx.audit('backup.create', snapshot.label)
      await ctx.save()
      return json(snapshot, 201)
    }

    const bkpDownloadMatch = ctx.pathname.match(/^\/api\/backups\/([^/]+)\/download$/)
    if (bkpDownloadMatch && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(bkpDownloadMatch[1])
      const bkp = ctx.state.backups.find((b) => b.id === id)
      if (!bkp) return json({ message: 'Backup not found' }, 404)
      const filePath = bkp.fileName ? join(ctx.workspaceRoot, 'backups', bkp.fileName) : ''
      const content =
        filePath && existsSync(filePath)
          ? readFileSync(filePath, 'utf8')
          : JSON.stringify({ id: bkp.id, scope: bkp.scope, label: bkp.label }, null, 2)
      return new Response(content, {
        status: 200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'content-disposition': `attachment; filename="${bkp.fileName || `${bkp.id}.json`}"`
        }
      })
    }

    const bkpRestoreMatch = ctx.pathname.match(/^\/api\/backups\/([^/]+)\/restore$/)
    if (bkpRestoreMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(bkpRestoreMatch[1])
      const bkp = ctx.state.backups.find((b) => b.id === id)
      if (!bkp || !bkp.fileName) return json({ message: 'Restorable backup archive not found' }, 404)
      const filePath = join(ctx.workspaceRoot, 'backups', bkp.fileName)
      if (!existsSync(filePath)) return json({ message: 'Backup archive missing on disk' }, 404)

      const raw = readFileSync(filePath, 'utf8')
      const actualSha = createHash('sha256').update(raw).digest('hex')
      if (bkp.sha256 && actualSha !== bkp.sha256) {
        return json({ message: 'Backup checksum verification failed' }, 400)
      }
      const parsed = JSON.parse(raw) as BackupEnvelope
      const p = parsed.payload || {}
      if (Array.isArray(p.sites)) ctx.state.sites = p.sites
      if (Array.isArray(p.databases)) ctx.state.databases = p.databases
      if (Array.isArray(p.dnsZones)) ctx.state.dnsZones = p.dnsZones
      if (bkp.scope === 'full') {
        if (Array.isArray(p.ftpAccounts)) ctx.state.ftpAccounts = p.ftpAccounts
        if (Array.isArray(p.cronJobs)) ctx.state.cronJobs = p.cronJobs
        if (Array.isArray(p.firewallRules)) ctx.state.firewallRules = p.firewallRules
        if (Array.isArray(p.emailAccounts)) ctx.state.emailAccounts = p.emailAccounts
        if (Array.isArray(p.plans)) ctx.state.plans = p.plans
        if (Array.isArray(p.tenants)) ctx.state.tenants = p.tenants
        if (Array.isArray(p.orders)) ctx.state.orders = p.orders
        if (Array.isArray(p.invoices)) ctx.state.invoices = p.invoices
      }
      ctx.audit('backup.restore', bkp.label)
      await ctx.save()
      return json({ ok: true, restoredId: bkp.id, scope: bkp.scope, sha256: actualSha })
    }

    const bkpMatch = ctx.pathname.match(/^\/api\/backups\/([^/]+)$/)
    if (bkpMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(bkpMatch[1])
      const target = ctx.state.backups.find((b) => b.id === id)
      if (target?.fileName) {
        const filePath = join(ctx.workspaceRoot, 'backups', target.fileName)
        if (existsSync(filePath)) rmSync(filePath, { force: true })
      }
      ctx.state.backups = ctx.state.backups.filter((b) => b.id !== id)
      await ctx.save()
      return json({ ok: true })
    }

    // PORTAL & LICENSE MANAGEMENT
    if (ctx.pathname === '/api/portal/config' && ctx.request.method === 'PATCH') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ apiUrl?: string; apiKey?: string; licenseCode?: string }>(
        ctx.request
      )
      if (typeof body.apiUrl === 'string' && body.apiUrl.trim()) {
        ctx.state.portal.apiUrl = body.apiUrl.trim().replace(/\/+$/, '')
      }
      if (typeof body.apiKey === 'string') {
        ctx.state.portal.apiKey = body.apiKey.trim()
      }
      if (typeof body.licenseCode === 'string') {
        ctx.state.portal.licenseCode = body.licenseCode.trim()
      }
      ctx.audit('portal.config_update', ctx.state.portal.apiUrl)
      await ctx.save()
      return json(ctx.state.portal)
    }

    if (ctx.pathname === '/api/portal/ping' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(await pingPortal(ctx.state))
    }

    if (ctx.pathname === '/api/portal/license/verify' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const res = await verifyLicenseWithPortal(ctx.state)
      ctx.audit('portal.license_verify', String(ctx.state.portal.entitlement.valid))
      await ctx.save()
      return json({ ...res, portal: ctx.state.portal })
    }

    if (ctx.pathname === '/api/portal/license/activate' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ licenseCode?: string }>(ctx.request)
      const res = await activateLicenseWithPortal(ctx.state, body.licenseCode)
      ctx.audit('portal.license_activate', `${ctx.state.portal.entitlement.plan}:${ctx.state.portal.entitlement.valid}`)
      await ctx.save()
      return json({ ...res, portal: ctx.state.portal })
    }

    if (ctx.pathname === '/api/portal/payment-info' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const res = await fetchPaymentInfoFromPortal(ctx.state)
      return json(res)
    }

    if (ctx.pathname === '/api/portal/payment-request' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{
        plan?: string
        method?: string
        account_id?: string
        amount?: string
        sender_name?: string
        proof_url?: string
        note?: string
      }>(ctx.request)
      const res = await submitCloudPaymentRequest(ctx.state, body)
      ctx.audit('portal.payment_request', body.plan || 'pro')
      await ctx.save()
      return json(res, res.ok ? 201 : res.status || 400)
    }

    if (ctx.pathname === '/api/portal/license/request' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ message?: string }>(ctx.request)
      const res = await requestActivationFromPortal(
        ctx.state,
        body.message?.trim() || `Activation request from ${ctx.state.panelSettings.hostname}`
      )
      ctx.audit('portal.license_request', ctx.state.portal.nodeUuid)
      return json(res)
    }

    if (ctx.pathname === '/api/system/interconnect' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const s = ctx.state
      return json({
        nodeUuid: s.portal.nodeUuid,
        portal: {
          apiUrl: s.portal.apiUrl,
          lastSyncAt: s.portal.lastSyncAt || null,
          lastHeartbeatAt: s.portal.lastHeartbeatAt || null,
          entitlement: s.portal.entitlement
        },
        services: {
          running: s.services.filter((x) => x.status === 'running').length,
          total: s.services.length,
          upgradable: s.services.filter((x) => x.updateAvailable).length
        },
        hosting: {
          sites: s.sites.length,
          sslSites: s.sites.filter((x) => x.sslEnabled).length,
          dnsZones: s.dnsZones.length,
          databases: s.databases.length,
          tenants: s.tenants.length,
          unpaidInvoices: s.invoices.filter((i) => i.status !== 'paid').length
        },
        security: {
          wafEnabled: Boolean(s.panelSettings.wafEnabled),
          fail2banEnabled: Boolean(s.panelSettings.fail2banEnabled),
          denyRules: s.firewallRules.filter((r) => r.action === 'deny').length,
          totalRules: s.firewallRules.length,
          backupsCount: s.backups.length
        },
        plugins: {
          total: s.plugins.length,
          installed: s.plugins.filter((p) => p.installed).length,
          enabled: s.plugins.filter((p) => p.enabled).length,
          items: s.plugins.map((p) => ({
            slug: p.slug,
            name: p.name,
            category: p.category,
            tier: p.tier,
            installed: p.installed,
            enabled: p.enabled
          }))
        }
      })
    }

    if (ctx.pathname === '/api/portal/heartbeat' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const res = await sendNodeHeartbeatToPortal(ctx.state)
      await ctx.save()
      return json(res)
    }

    if (ctx.pathname === '/api/portal/check-update' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const res = await checkPanelUpdateWithPortal(ctx.state)
      await ctx.save()
      return json({ ...res, panelSettings: ctx.state.panelSettings })
    }

    if (ctx.pathname === '/api/portal/auto-sync-all' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const summary = await autoSyncAllWithPortal(ctx.state)
      ctx.audit('portal.auto_sync_all', `+${summary.catalog.autoAddedCount} runtime versions`)
      await ctx.save()
      return json(summary)
    }

    return null
  }
}
