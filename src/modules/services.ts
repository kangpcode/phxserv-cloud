import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  controlServiceUnit,
  probeHostService,
  readServiceLogLines
} from '../core/executor'
import { json, readBody, requireAdmin } from '../core/http'
import {
  detectAndSyncSoftwareCatalog,
  refreshServiceUpdateFlags,
  syncSoftwareCatalogFromPortal
} from '../core/portalClient'
import type { CloudModule } from '../types'

function defaultServiceConfig(app: string): string {
  if (app === 'nginx') {
    return `worker_processes auto;\nevents { worker_connections 1024; }\nhttp {\n  include mime.types;\n  default_type application/octet-stream;\n  sendfile on;\n  keepalive_timeout 65;\n  gzip on;\n}\n`
  }
  if (app === 'caddy') {
    return `{\n  admin localhost:2019\n  email admin@localhost\n}\n`
  }
  if (app === 'php') {
    return `[PHP]\nmemory_limit = 256M\nupload_max_filesize = 64M\npost_max_size = 64M\nmax_execution_time = 60\n`
  }
  if (app === 'mysql' || app === 'mariadb') {
    return `[mysqld]\nbind-address = 127.0.0.1\nport = 3306\nmax_connections = 200\ninnodb_buffer_pool_size = 256M\n`
  }
  if (app === 'redis') {
    return `bind 127.0.0.1\nport 6379\nmaxmemory 256mb\nmaxmemory-policy allkeys-lru\n`
  }
  return `# PhoeniXServ managed config for ${app}\n`
}

export const servicesModule: CloudModule = {
  id: 'services',
  name: 'PhoeniXServ Runtime Manager',
  version: '1.1.0',
  description:
    'Manage Nginx, Caddy, Apache, PHP-FPM, MySQL, Redis, host binary detection, config & logs synced from Portal.',
  async handle(ctx) {
    if (ctx.pathname === '/api/services' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(ctx.state.services)
    }

    if (ctx.pathname === '/api/services/sync' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const result = await syncSoftwareCatalogFromPortal(ctx.state)
      ctx.audit('services.sync_portal', `${result.synced} modules (+${result.autoAddedCount} new)`)
      await ctx.save()
      return json({ ...result, services: ctx.state.services })
    }

    if (ctx.pathname === '/api/services/detect-updates' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ autoAdd?: boolean; includeUpstreamFallback?: boolean }>(ctx.request)
      const result = await detectAndSyncSoftwareCatalog(ctx.state, {
        autoAdd: body.autoAdd !== false,
        includeUpstreamFallback: body.includeUpstreamFallback !== false
      })
      ctx.audit(
        'services.detect_updates',
        `+${result.autoAddedCount} added, ${result.upgradableServices.length} upgradable`
      )
      await ctx.save()
      return json({ ...result, services: ctx.state.services })
    }

    if (ctx.pathname === '/api/services/upgrade-all' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const now = new Date().toISOString()
      const upgraded: Array<{ id: string; app: string; from: string; to: string }> = []
      for (const svc of ctx.state.services) {
        refreshServiceUpdateFlags(svc)
        if (svc.updateAvailable && svc.latestAvailableVersion) {
          const prev = svc.installedVersion
          svc.installedVersion = svc.latestAvailableVersion
          svc.updatedAt = now
          refreshServiceUpdateFlags(svc)
          upgraded.push({ id: svc.id, app: svc.app, from: prev, to: svc.installedVersion })
        }
      }
      ctx.audit('services.upgrade_all', `${upgraded.length} upgraded`)
      await ctx.save()
      return json({ ok: true, upgraded, services: ctx.state.services })
    }

    if (ctx.pathname === '/api/services/probe' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const now = new Date().toISOString()
      const probed = ctx.state.services.map((svc) => {
        const hostInfo = probeHostService(svc.app)
        svc.binaryPath = hostInfo.binaryPath
        svc.detectedVersion = hostInfo.versionText
        if (ctx.state.panelSettings.execMode === 'systemd' && hostInfo.found) {
          svc.status = hostInfo.activeInSystemd ? 'running' : 'stopped'
        }
        svc.updatedAt = now
        return {
          id: svc.id,
          app: svc.app,
          found: hostInfo.found,
          binaryPath: hostInfo.binaryPath,
          versionText: hostInfo.versionText,
          activeInSystemd: hostInfo.activeInSystemd
        }
      })
      ctx.audit('services.probe_host', `${probed.filter((p) => p.found).length} detected`)
      await ctx.save()
      return json({ ok: true, probed, services: ctx.state.services })
    }

    const logsMatch = ctx.pathname.match(/^\/api\/services\/([^/]+)\/logs$/)
    if (logsMatch && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(logsMatch[1])
      const svc = ctx.state.services.find((s) => s.id === id || s.app === id)
      if (!svc) return json({ message: 'Service not found' }, 404)
      const lines = Math.min(300, Math.max(10, Number(ctx.url.searchParams.get('lines') || 80)))
      const output = readServiceLogLines(ctx.state.panelSettings.execMode, ctx.workspaceRoot, svc.app, lines)
      return json({ id: svc.id, app: svc.app, logs: output })
    }

    const cfgMatch = ctx.pathname.match(/^\/api\/services\/([^/]+)\/config$/)
    if (cfgMatch) {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(cfgMatch[1])
      const svc = ctx.state.services.find((s) => s.id === id || s.app === id)
      if (!svc) return json({ message: 'Service not found' }, 404)
      const cfgDir = join(ctx.workspaceRoot, 'configs')
      mkdirSync(cfgDir, { recursive: true })
      const cfgPath = join(cfgDir, `${svc.app}.conf`)
      if (ctx.request.method === 'GET') {
        if (!existsSync(cfgPath)) {
          writeFileSync(cfgPath, defaultServiceConfig(svc.app), 'utf8')
        }
        return json({ id: svc.id, app: svc.app, path: cfgPath, content: readFileSync(cfgPath, 'utf8') })
      }
      if (ctx.request.method === 'PUT') {
        const body = await readBody<{ content?: string }>(ctx.request)
        if (typeof body.content !== 'string') {
          return json({ message: 'content string is required' }, 400)
        }
        writeFileSync(cfgPath, body.content, 'utf8')
        ctx.audit('service.config_save', svc.app)
        await ctx.save()
        return json({ ok: true, id: svc.id, app: svc.app, path: cfgPath })
      }
    }

    const actionMatch = ctx.pathname.match(
      /^\/api\/services\/([^/]+)\/(start|stop|restart|install|upgrade-latest)$/
    )
    if (actionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(actionMatch[1])
      const action = actionMatch[2]
      const svc = ctx.state.services.find((s) => s.id === id || s.app === id)
      if (!svc) return json({ message: 'Service not found' }, 404)

      const now = new Date().toISOString()
      let unitResult: { ok: boolean; output: string } | undefined

      if (action === 'start' || action === 'stop' || action === 'restart') {
        unitResult = await controlServiceUnit(
          ctx.state.panelSettings.execMode,
          ctx.workspaceRoot,
          svc.app,
          action
        )
        if (!unitResult.ok && ctx.state.panelSettings.execMode === 'systemd') {
          return json({ message: unitResult.output, service: svc }, 500)
        }
        if (action === 'start' || action === 'restart') {
          svc.status = 'running'
          svc.pid = svc.pid || 1000 + Math.floor(Math.random() * 8000)
          svc.memoryMb = svc.memoryMb || 48
        } else {
          svc.status = 'stopped'
          svc.pid = undefined
          svc.memoryMb = 0
        }
        svc.updatedAt = now
      } else if (action === 'install') {
        const body = await readBody<{ version?: string }>(ctx.request)
        if (!body.version?.trim()) return json({ message: 'version is required' }, 400)
        svc.installedVersion = body.version.trim()
        svc.updatedAt = now
        refreshServiceUpdateFlags(svc)
      } else if (action === 'upgrade-latest') {
        refreshServiceUpdateFlags(svc)
        const targetVer = svc.latestAvailableVersion || svc.availableVersions[0]?.version
        if (!targetVer) return json({ message: 'No available version to upgrade' }, 400)
        svc.installedVersion = targetVer
        svc.updatedAt = now
        refreshServiceUpdateFlags(svc)
      }

      ctx.audit(`service.${action}`, `${svc.app}:${svc.installedVersion}`)
      await ctx.save()
      return json({ ...svc, executionOutput: unitResult?.output })
    }

    return null
  }
}
