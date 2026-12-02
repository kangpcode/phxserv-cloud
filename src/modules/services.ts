import { json, readBody, requireAdmin } from '../core/http'
import { syncSoftwareCatalogFromPortal } from '../core/portalClient'
import type { CloudModule } from '../types'

export const servicesModule: CloudModule = {
  id: 'services',
  name: 'PhoeniXServ Runtime Manager',
  version: '1.0.0',
  description: 'Manage Nginx, Caddy, Apache, PHP-FPM, MySQL, Redis, and software versions synced from Portal.',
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
      ctx.audit('services.sync_portal', `${result.synced} modules`)
      await ctx.save()
      return json({ ...result, services: ctx.state.services })
    }

    const actionMatch = ctx.pathname.match(/^\/api\/services\/([^/]+)\/(start|stop|restart|install)$/)
    if (actionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(actionMatch[1])
      const action = actionMatch[2]
      const svc = ctx.state.services.find((s) => s.id === id || s.app === id)
      if (!svc) return json({ message: 'Service not found' }, 404)

      const now = new Date().toISOString()
      if (action === 'start' || action === 'restart') {
        svc.status = 'running'
        svc.pid = svc.pid || 1000 + Math.floor(Math.random() * 8000)
        svc.memoryMb = svc.memoryMb || 48
        svc.updatedAt = now
      } else if (action === 'stop') {
        svc.status = 'stopped'
        svc.pid = undefined
        svc.memoryMb = 0
        svc.updatedAt = now
      } else if (action === 'install') {
        const body = await readBody<{ version?: string }>(ctx.request)
        if (!body.version?.trim()) return json({ message: 'version is required' }, 400)
        svc.installedVersion = body.version.trim()
        svc.updatedAt = now
      }

      ctx.audit(`service.${action}`, `${svc.app}:${svc.installedVersion}`)
      await ctx.save()
      return json(svc)
    }

    return null
  }
}
