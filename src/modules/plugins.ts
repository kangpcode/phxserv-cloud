import { randomId } from '../core/auth'
import { json, readBody, requireAdmin } from '../core/http'
import {
  checkPanelUpdateWithPortal,
  pingPortal,
  requestActivationFromPortal,
  sendNodeHeartbeatToPortal,
  syncPluginsFromPortal,
  verifyLicenseWithPortal
} from '../core/portalClient'
import type { CloudModule } from '../types'

export const pluginsAndPortalModule: CloudModule = {
  id: 'plugins-portal',
  name: 'aaPanel Plugins, Backups & Portal Sync',
  version: '1.0.0',
  description: 'Plugin marketplace with license gating, backup snapshots, and central Portal integration.',
  async handle(ctx) {
    // PLUGINS (aaPanel style)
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
      return json({ ok: res.ok, status: res.status, plugins: ctx.state.plugins })
    }

    const pluginActionMatch = ctx.pathname.match(
      /^\/api\/plugins\/([^/]+)\/(install|uninstall|toggle|config)$/
    )
    if (pluginActionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const slugOrId = decodeURIComponent(pluginActionMatch[1])
      const action = pluginActionMatch[2]
      const plugin = ctx.state.plugins.find((p) => p.slug === slugOrId || p.id === slugOrId)
      if (!plugin) return json({ message: 'Plugin not found' }, 404)

      if (
        (action === 'install' || action === 'toggle') &&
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

      if (action === 'install') {
        plugin.installed = true
        plugin.enabled = true
        plugin.installedAt = new Date().toISOString()
      } else if (action === 'uninstall') {
        plugin.installed = false
        plugin.enabled = false
      } else if (action === 'toggle') {
        if (!plugin.installed) return json({ message: 'Install plugin first' }, 400)
        plugin.enabled = !plugin.enabled
      } else if (action === 'config') {
        const body = await readBody<{ config?: Record<string, unknown> }>(ctx.request)
        plugin.config = { ...plugin.config, ...(body.config || {}) }
      }

      ctx.audit(`plugin.${action}`, plugin.slug)
      await ctx.save()
      return json(plugin)
    }

    // BACKUPS
    if (ctx.pathname === '/api/backups' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(ctx.state.backups)
    }

    if (ctx.pathname === '/api/backups' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ scope?: 'full' | 'site' | 'database'; label?: string }>(ctx.request)
      const snapshot = {
        id: randomId('bkp_', 6),
        scope: body.scope || 'full',
        label: body.label?.trim() || `Snapshot ${new Date().toISOString().slice(0, 16)}`,
        sizeKb: Math.max(64, Math.round(JSON.stringify(ctx.state).length / 1024)),
        status: 'completed' as const,
        createdAt: new Date().toISOString()
      }
      ctx.state.backups.unshift(snapshot)
      ctx.audit('backup.create', snapshot.label)
      await ctx.save()
      return json(snapshot, 201)
    }

    const bkpMatch = ctx.pathname.match(/^\/api\/backups\/([^/]+)$/)
    if (bkpMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(bkpMatch[1])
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
      return json(await checkPanelUpdateWithPortal(ctx.state))
    }

    return null
  }
}
