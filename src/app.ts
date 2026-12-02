import {
  CLOUD_SESSION_COOKIE,
  parseCookies,
  randomId,
  sessionCookieHeader,
  signSession,
  verifyPassword,
  verifySession
} from './core/auth'
import { canAccessTenant, html, json, readBody, redirect, requireAdmin, requireAuth } from './core/http'
import { ModuleRegistry } from './core/moduleRegistry'
import { CloudStore, createSeedCloudState, resolveWorkspaceRoot } from './core/store'
import { billingModule } from './modules/billing'
import { dnsEmailModule } from './modules/dnsEmail'
import { hostingModule } from './modules/hosting'
import { pluginsAndPortalModule } from './modules/plugins'
import { servicesModule } from './modules/services'
import { systemOpsModule } from './modules/systemOps'
import { telemetryModule } from './modules/telemetry'
import type { CloudEnv, CloudRequestContext, CloudState } from './types'
import { renderAdminDashboardPage, renderClientDashboardPage, renderCloudLoginPage } from './ui'

interface RateLimitEntry {
  count: number
  resetAt: number
}

function sanitizeStateForRole(state: CloudState, ctx: CloudRequestContext): Record<string, unknown> {
  const isAdmin = ctx.session?.role === 'admin'
  const safeUsers = state.users
    .filter((u) => isAdmin || u.id === ctx.session?.userId)
    .map(({ passwordHash: _p, ...rest }) => rest)

  const safeFtp = state.ftpAccounts
    .filter((f) => canAccessTenant(ctx, f.tenantId))
    .map(({ passwordHash: _p, ...rest }) => rest)

  const maskedPortal = isAdmin
    ? {
        ...state.portal,
        apiKey: state.portal.apiKey
      }
    : {
        apiUrl: state.portal.apiUrl,
        entitlement: state.portal.entitlement
      }

  return {
    panelSettings: state.panelSettings,
    portal: maskedPortal,
    users: safeUsers,
    services: state.services,
    sites: state.sites.filter((s) => canAccessTenant(ctx, s.tenantId)),
    databases: state.databases.filter((d) => canAccessTenant(ctx, d.tenantId)),
    ftpAccounts: safeFtp,
    cronJobs: state.cronJobs.filter((c) => canAccessTenant(ctx, c.tenantId)),
    firewallRules: isAdmin ? state.firewallRules : [],
    dnsZones: state.dnsZones.filter((z) => canAccessTenant(ctx, z.tenantId)),
    emailAccounts: state.emailAccounts
      .filter((e) => canAccessTenant(ctx, e.tenantId))
      .map(({ passwordHash: _p, ...safe }) => safe),
    containers: isAdmin ? state.containers : [],
    plans: state.plans,
    tenants: state.tenants.filter((t) => canAccessTenant(ctx, t.id)),
    orders: state.orders.filter((o) => canAccessTenant(ctx, o.tenantId)),
    invoices: state.invoices.filter((i) => canAccessTenant(ctx, i.tenantId)),
    tickets: state.tickets.filter((t) => canAccessTenant(ctx, t.tenantId)),
    plugins: isAdmin ? state.plugins : state.plugins.filter((p) => p.enabled),
    backups: isAdmin ? state.backups : [],
    auditLogs: isAdmin ? state.auditLogs : []
  }
}

export function createCloudApp(envInput: CloudEnv = {}, customStore?: CloudStore) {
  const env: CloudEnv = { ...process.env, ...envInput }
  const dataFile =
    env.CLOUD_DATA_FILE === ':memory:'
      ? null
      : env.CLOUD_DATA_FILE || './data/phxserv-cloud-state.json'

  const store = customStore || new CloudStore(dataFile, env)
  const workspaceRoot = resolveWorkspaceRoot(env)

  const registry = new ModuleRegistry()
  registry.register(telemetryModule)
  registry.register(servicesModule)
  registry.register(hostingModule)
  registry.register(dnsEmailModule)
  registry.register(billingModule)
  registry.register(pluginsAndPortalModule)
  registry.register(systemOpsModule)

  const loginAttempts = new Map<string, RateLimitEntry>()

  function getClientKey(request: Request): string {
    return (
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'local'
    )
  }

  function isRateLimited(clientKey: string): boolean {
    const entry = loginAttempts.get(clientKey)
    if (!entry) return false
    if (Date.now() > entry.resetAt) {
      loginAttempts.delete(clientKey)
      return false
    }
    return entry.count >= 8
  }

  function recordFailedLogin(clientKey: string): void {
    const now = Date.now()
    const current = loginAttempts.get(clientKey)
    if (!current || now > current.resetAt) {
      loginAttempts.set(clientKey, { count: 1, resetAt: now + 5 * 60_000 })
      return
    }
    current.count += 1
  }

  async function handleRequest(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const pathname = url.pathname.replace(/\/+$/, '') || '/'
    const isHttps = url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https'
    const state = store.load()

    const cookies = parseCookies(request.headers.get('cookie'))
    const rawSession = verifySession(cookies[CLOUD_SESSION_COOKIE], env)
    const activeUser = rawSession
      ? state.users.find((u) => u.id === rawSession.userId && u.active) || null
      : null

    const session = activeUser
      ? {
          userId: activeUser.id,
          username: activeUser.username,
          role: activeUser.role,
          tenantId: activeUser.tenantId
        }
      : null

    const ctx: CloudRequestContext = {
      request,
      url,
      pathname,
      session,
      state,
      save: () => store.save(),
      env,
      workspaceRoot,
      audit: (action: string, target = '') => {
        state.auditLogs.unshift({
          id: randomId('aud_', 6),
          actor: session?.username || 'system',
          role: session?.role || 'admin',
          action,
          target,
          createdAt: new Date().toISOString()
        })
        if (state.auditLogs.length > 300) {
          state.auditLogs.length = 300
        }
      }
    }

    // Health check (unauthenticated)
    if (pathname === '/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'phxserv-cloud',
        version: state.panelSettings.panelVersion,
        node: state.panelSettings.hostname,
        modules: registry.list().map((m) => m.id)
      })
    }

    // UI Routes
    if (pathname === '/login' && request.method === 'GET') {
      if (session) {
        return redirect(session.role === 'admin' ? '/admin' : '/client')
      }
      return html(renderCloudLoginPage(state.panelSettings.panelName, state.panelSettings.panelVersion))
    }

    if (pathname === '/' && request.method === 'GET') {
      if (!session) return redirect('/login')
      return redirect(session.role === 'admin' ? '/admin' : '/client')
    }

    if (pathname === '/admin' && request.method === 'GET') {
      if (!session) return redirect('/login')
      if (session.role !== 'admin') return redirect('/client')
      return html(renderAdminDashboardPage(session.username, state))
    }

    if (pathname === '/client' && request.method === 'GET') {
      if (!session) return redirect('/login')
      return html(renderClientDashboardPage(session.username, state))
    }

    // Auth APIs
    if (pathname === '/api/auth/login' && request.method === 'POST') {
      const clientKey = getClientKey(request)
      if (isRateLimited(clientKey)) {
        return json({ message: 'Too many failed login attempts. Try again later.' }, 429)
      }
      const body = await readBody<{ username?: string; password?: string }>(request)
      const username = body.username?.trim() || ''
      const password = body.password || ''
      const user = state.users.find((u) => u.username === username && u.active)
      if (!user || !verifyPassword(password, user.passwordHash)) {
        recordFailedLogin(clientKey)
        return json({ message: 'Invalid username or password' }, 401)
      }
      loginAttempts.delete(clientKey)
      const token = signSession(user, env)
      ctx.audit('auth.login', user.username)
      await store.save()
      return json(
        {
          ok: true,
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
            tenantId: user.tenantId
          },
          redirectTo: user.role === 'admin' ? '/admin' : '/client'
        },
        200,
        {
          'set-cookie': sessionCookieHeader(token, isHttps)
        }
      )
    }

    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      if (session) {
        ctx.audit('auth.logout', session.username)
        await store.save()
      }
      return json({ ok: true }, 200, {
        'set-cookie': sessionCookieHeader('', isHttps, 0)
      })
    }

    if (pathname === '/api/auth/me' && request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json({ user: session })
    }

    // Core Panel State / Settings / Modules / Backup Snapshot
    if (pathname === '/api/modules' && request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(
        registry.list().map((m) => ({
          id: m.id,
          name: m.name,
          version: m.version,
          description: m.description
        }))
      )
    }

    if (pathname === '/api/state' && request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(sanitizeStateForRole(state, ctx))
    }

    if (pathname === '/api/settings' && request.method === 'PATCH') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<Partial<CloudState['panelSettings']>>(request)
      if (body.panelName?.trim()) state.panelSettings.panelName = body.panelName.trim()
      if (body.hostname?.trim()) state.panelSettings.hostname = body.hostname.trim()
      if (body.execMode === 'dry-run' || body.execMode === 'systemd') {
        state.panelSettings.execMode = body.execMode
      }
      if (
        body.defaultWebServer === 'nginx' ||
        body.defaultWebServer === 'caddy' ||
        body.defaultWebServer === 'apache'
      ) {
        state.panelSettings.defaultWebServer = body.defaultWebServer
      }
      if (body.defaultPhpVersion?.trim()) {
        state.panelSettings.defaultPhpVersion = body.defaultPhpVersion.trim()
      }
      if (typeof body.wafEnabled === 'boolean') state.panelSettings.wafEnabled = body.wafEnabled
      if (typeof body.fail2banEnabled === 'boolean') {
        state.panelSettings.fail2banEnabled = body.fail2banEnabled
      }
      if (typeof body.autoSyncCatalog === 'boolean') {
        state.panelSettings.autoSyncCatalog = body.autoSyncCatalog
      }
      if (typeof body.autoAddNewVersions === 'boolean') {
        state.panelSettings.autoAddNewVersions = body.autoAddNewVersions
      }
      ctx.audit('settings.update', state.panelSettings.hostname)
      await store.save()
      return json(state.panelSettings)
    }

    if (pathname === '/api/export' && request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(state, 200, {
        'content-disposition': 'attachment; filename="phxserv-cloud-snapshot.json"'
      })
    }

    if (pathname === '/api/import' && request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<Partial<CloudState>>(request)
      if (!body || !Array.isArray(body.users) || !Array.isArray(body.services)) {
        return json({ message: 'Invalid CloudState JSON payload' }, 400)
      }
      const fresh = createSeedCloudState(env)
      const merged: CloudState = {
        ...fresh,
        ...body,
        panelSettings: { ...fresh.panelSettings, ...(body.panelSettings || {}) },
        portal: { ...fresh.portal, ...(body.portal || {}) }
      }
      store.reset(merged)
      return json({ ok: true })
    }

    // Dispatch across registered monolith modules
    const modRes = await registry.dispatch(ctx)
    if (modRes) return modRes

    return json({ message: 'Not Found' }, 404)
  }

  return {
    handleRequest,
    store,
    registry,
    env
  }
}
