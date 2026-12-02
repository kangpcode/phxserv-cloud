import {
  CLOUD_SESSION_COOKIE,
  hashPassword,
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
import type { CloudEnv, CloudRequestContext, CloudState, PanelMode, UserRole } from './types'
import {
  renderAdminDashboardPage,
  renderClientDashboardPage,
  renderCloudLoginPage,
  renderResellerDashboardPage,
  renderSetupWizardPage,
  renderStatusPage
} from './ui/index'

interface RateLimitEntry {
  count: number
  resetAt: number
}

function defaultRouteForRole(role: UserRole, panelMode: PanelMode): string {
  if (role === 'admin') return '/admin'
  if (panelMode === 'individual') return '/login'
  if (role === 'reseller') return '/reseller'
  return '/client'
}

function sanitizeStateForRole(state: CloudState, ctx: CloudRequestContext): Record<string, unknown> {
  const isAdmin = ctx.session?.role === 'admin'
  const isReseller = ctx.session?.role === 'reseller'
  const isIndividual = state.panelSettings.panelMode === 'individual'

  const safeUsers = state.users
    .filter((u) => {
      if (isAdmin) return true
      if (isReseller) return u.id === ctx.session?.userId || u.resellerId === ctx.session?.resellerId
      return u.id === ctx.session?.userId
    })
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
    resellers: isIndividual
      ? []
      : isAdmin
        ? state.resellers
        : isReseller
          ? state.resellers.filter((r) => r.id === ctx.session?.resellerId)
          : [],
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
    plans: isIndividual ? [] : state.plans,
    tenants: isIndividual
      ? state.tenants.slice(0, 1)
      : state.tenants.filter((t) => canAccessTenant(ctx, t.id)),
    orders: isIndividual ? [] : state.orders.filter((o) => canAccessTenant(ctx, o.tenantId)),
    invoices: isIndividual ? [] : state.invoices.filter((i) => canAccessTenant(ctx, i.tenantId)),
    tickets: isIndividual ? [] : state.tickets.filter((t) => canAccessTenant(ctx, t.tenantId)),
    promoCodes: isIndividual
      ? []
      : isAdmin
        ? state.promoCodes
        : state.promoCodes.filter((p) => p.active).map((p) => ({ id: p.id, code: p.code, discountPct: p.discountPct, active: p.active })),
    kbArticles: isAdmin ? state.kbArticles : state.kbArticles.filter((k) => k.published),
    announcements: isAdmin ? state.announcements : state.announcements.filter((a) => a.published),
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
          tenantId: activeUser.tenantId,
          resellerId: activeUser.resellerId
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
        panelMode: state.panelSettings.panelMode,
        setupCompleted: state.panelSettings.setupCompleted,
        node: state.panelSettings.hostname,
        modules: registry.list().map((m) => m.id)
      })
    }

    // UI Routes
    if (pathname === '/status' && request.method === 'GET') {
      return html(renderStatusPage(state))
    }

    if (pathname === '/setup' && request.method === 'GET') {
      if (state.panelSettings.setupCompleted && session?.role !== 'admin') {
        return redirect(session ? defaultRouteForRole(session.role, state.panelSettings.panelMode) : '/login')
      }
      return html(renderSetupWizardPage(state, Boolean(session?.role === 'admin')))
    }

    if (pathname === '/login' && request.method === 'GET') {
      if (session) {
        return redirect(defaultRouteForRole(session.role, state.panelSettings.panelMode))
      }
      return html(renderCloudLoginPage(state))
    }

    if (pathname === '/' && request.method === 'GET') {
      if (!state.panelSettings.setupCompleted) return redirect('/setup')
      if (!session) return redirect('/login')
      return redirect(defaultRouteForRole(session.role, state.panelSettings.panelMode))
    }

    if (pathname === '/admin' && request.method === 'GET') {
      if (!session) return redirect('/login')
      if (session.role !== 'admin') {
        return redirect(defaultRouteForRole(session.role, state.panelSettings.panelMode))
      }
      return html(renderAdminDashboardPage(session.username, state))
    }

    if (pathname === '/reseller' && request.method === 'GET') {
      if (!session) return redirect('/login')
      if (state.panelSettings.panelMode === 'individual') return redirect('/admin')
      if (session.role !== 'reseller' && session.role !== 'admin') return redirect('/client')
      return html(renderResellerDashboardPage(session.username, state))
    }

    if (pathname === '/client' && request.method === 'GET') {
      if (!session) return redirect('/login')
      if (state.panelSettings.panelMode === 'individual') return redirect('/admin')
      return html(renderClientDashboardPage(session.username, state))
    }

    // Auth & Setup APIs
    if (pathname === '/api/setup/apply' && request.method === 'POST') {
      if (state.panelSettings.setupCompleted && session?.role !== 'admin') {
        return json({ message: 'Setup already completed. Sign in as root admin to switch edition.' }, 403)
      }
      const body = await readBody<{
        panelMode?: PanelMode
        panelName?: string
        hostname?: string
        execMode?: 'dry-run' | 'systemd'
        defaultWebServer?: 'nginx' | 'caddy' | 'apache'
        defaultPhpVersion?: string
        allowClientRegistration?: boolean
        portalApiUrl?: string
        portalApiKey?: string
        licenseCode?: string
      }>(request)

      const nextMode: PanelMode = body.panelMode === 'individual' ? 'individual' : 'business'
      state.panelSettings.panelMode = nextMode
      state.panelSettings.setupCompleted = true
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
      if (typeof body.allowClientRegistration === 'boolean') {
        state.panelSettings.allowClientRegistration = body.allowClientRegistration
      } else {
        state.panelSettings.allowClientRegistration = nextMode === 'business'
      }
      if (body.portalApiUrl?.trim()) {
        state.portal.apiUrl = body.portalApiUrl.trim().replace(/\/+$/, '')
      }
      if (typeof body.portalApiKey === 'string' && body.portalApiKey.trim()) {
        state.portal.apiKey = body.portalApiKey.trim()
      }
      if (typeof body.licenseCode === 'string' && body.licenseCode.trim()) {
        state.portal.licenseCode = body.licenseCode.trim()
      }

      state.portal.entitlement.whmcsBillingEnabled = nextMode === 'business'
      if (nextMode === 'individual' && state.tenants.length === 0) {
        const now = new Date().toISOString()
        state.tenants.push({
          id: 'ten_personal',
          name: 'Personal Server',
          email: state.users[0]?.email || 'admin@phxserv.local',
          company: 'Self-Hosted Node',
          planId: 'personal_unlimited',
          userId: state.users[0]?.id || 'usr_admin',
          status: 'active',
          diskUsedMb: 0,
          bandwidthUsedGb: 0,
          createdAt: now,
          updatedAt: now
        })
      } else if (nextMode === 'business' && state.plans.length === 0) {
        const seeded = createSeedCloudState(env)
        state.plans = seeded.plans
        if (state.tenants.length === 0) state.tenants = seeded.tenants
      }

      ctx.audit('setup.apply', `mode=${nextMode}`)
      await store.save()
      return json({
        ok: true,
        panelSettings: state.panelSettings,
        redirectTo: session ? '/admin' : '/login'
      })
    }

    if (pathname === '/api/auth/register' && request.method === 'POST') {
      if (state.panelSettings.panelMode === 'individual') {
        return json({ message: 'Client registration is disabled in Individual Server Mode' }, 403)
      }
      if (state.panelSettings.allowClientRegistration === false) {
        return json({ message: 'Self-registration is disabled by the administrator' }, 403)
      }
      const body = await readBody<{
        name?: string
        email?: string
        company?: string
        username?: string
        password?: string
      }>(request)
      const username = body.username?.trim() || ''
      const email = body.email?.trim() || ''
      const name = body.name?.trim() || username
      const password = body.password || ''
      if (!username || !email.includes('@') || password.length < 6) {
        return json({ message: 'Valid username, email, and password (min 6 chars) required' }, 400)
      }
      if (state.users.some((u) => u.username === username || u.email === email)) {
        return json({ message: 'Username or email already registered' }, 409)
      }
      const now = new Date().toISOString()
      const tenantId = randomId('ten_', 6)
      const userId = randomId('usr_', 6)
      const newUser = {
        id: userId,
        username,
        email,
        fullName: name,
        company: body.company?.trim(),
        passwordHash: hashPassword(password),
        role: 'client' as const,
        tenantId,
        active: true,
        createdAt: now
      }
      state.users.push(newUser)
      state.tenants.unshift({
        id: tenantId,
        name,
        email,
        company: body.company?.trim(),
        planId: state.plans[0]?.id || 'plan_starter',
        userId,
        status: 'active',
        diskUsedMb: 0,
        bandwidthUsedGb: 0,
        walletBalance: 0,
        createdAt: now,
        updatedAt: now
      })
      const token = signSession(newUser, env)
      ctx.audit('auth.register', username)
      await store.save()
      return json(
        {
          ok: true,
          user: { id: newUser.id, username: newUser.username, role: newUser.role, tenantId },
          redirectTo: '/client'
        },
        201,
        { 'set-cookie': sessionCookieHeader(token, isHttps) }
      )
    }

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
      if (state.panelSettings.panelMode === 'individual' && user.role !== 'admin') {
        return json({ message: 'Client/Reseller login is disabled in Individual Server Mode' }, 403)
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
            tenantId: user.tenantId,
            resellerId: user.resellerId
          },
          redirectTo: defaultRouteForRole(user.role, state.panelSettings.panelMode)
        },
        200,
        {
          'set-cookie': sessionCookieHeader(token, isHttps)
        }
      )
    }

    if (pathname === '/api/auth/change-password' && request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{ currentPassword?: string; newPassword?: string }>(request)
      const user = state.users.find((u) => u.id === ctx.session!.userId)
      if (!user) return json({ message: 'User not found' }, 404)
      if (!verifyPassword(body.currentPassword || '', user.passwordHash)) {
        return json({ message: 'Current password is incorrect' }, 400)
      }
      if (!body.newPassword || body.newPassword.length < 6) {
        return json({ message: 'New password must be at least 6 characters' }, 400)
      }
      user.passwordHash = hashPassword(body.newPassword)
      ctx.audit('auth.password_change', user.username)
      await store.save()
      return json({ ok: true })
    }

    if (pathname === '/api/auth/profile' && request.method === 'PATCH') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{ fullName?: string; email?: string; company?: string }>(request)
      const user = state.users.find((u) => u.id === ctx.session!.userId)
      if (!user) return json({ message: 'User not found' }, 404)
      if (body.fullName?.trim()) user.fullName = body.fullName.trim()
      if (body.email?.trim()) user.email = body.email.trim()
      if (body.company !== undefined) user.company = body.company.trim()
      if (user.tenantId) {
        const tenant = state.tenants.find((t) => t.id === user.tenantId)
        if (tenant) {
          if (body.fullName?.trim()) tenant.name = body.fullName.trim()
          if (body.email?.trim()) tenant.email = body.email.trim()
          if (body.company !== undefined) tenant.company = body.company.trim()
          tenant.updatedAt = new Date().toISOString()
        }
      }
      ctx.audit('auth.profile_update', user.username)
      await store.save()
      const { passwordHash: _p, ...safe } = user
      return json({ ok: true, user: safe })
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
      if (typeof body.autoUpdatePlugins === 'boolean') {
        state.panelSettings.autoUpdatePlugins = body.autoUpdatePlugins
      }
      if (typeof body.allowClientRegistration === 'boolean') {
        state.panelSettings.allowClientRegistration = body.allowClientRegistration
      }
      if (typeof body.resellerDefaultCommissionPct === 'number') {
        state.panelSettings.resellerDefaultCommissionPct = Math.min(90, Math.max(0, body.resellerDefaultCommissionPct))
      }
      if (body.panelMode === 'individual' || body.panelMode === 'business') {
        state.panelSettings.panelMode = body.panelMode
        state.portal.entitlement.whmcsBillingEnabled = body.panelMode === 'business'
        if (body.panelMode === 'business' && state.plans.length === 0) {
          const seeded = createSeedCloudState({ ...env, CLOUD_MODE: 'business' })
          state.plans = seeded.plans
          if (state.tenants.length === 0) state.tenants = seeded.tenants
        }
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
