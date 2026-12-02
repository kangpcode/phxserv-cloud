import { existsSync, mkdirSync, realpathSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import type { CloudRequestContext } from '../types'

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...headers
    }
  })
}

export function html(body: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      ...headers
    }
  })
}

export function redirect(location: string, headers: Record<string, string> = {}): Response {
  return new Response(null, { status: 302, headers: { Location: location, ...headers } })
}

export async function readBody<T = Record<string, any>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T
  } catch {
    return {} as T
  }
}

export function requireAuth(ctx: CloudRequestContext): Response | null {
  if (!ctx.session) return json({ message: 'Authentication required' }, 401)
  return null
}

export function requireAdmin(ctx: CloudRequestContext): Response | null {
  if (!ctx.session) return json({ message: 'Authentication required' }, 401)
  if (ctx.session.role !== 'admin') return json({ message: 'Root admin access required' }, 403)
  return null
}

export function requireAdminOrReseller(ctx: CloudRequestContext): Response | null {
  if (!ctx.session) return json({ message: 'Authentication required' }, 401)
  if (ctx.session.role !== 'admin' && ctx.session.role !== 'reseller') {
    return json({ message: 'Admin or Reseller access required' }, 403)
  }
  return null
}

export function requireBusinessMode(ctx: CloudRequestContext): Response | null {
  if (ctx.state.panelSettings.panelMode === 'individual') {
    return json(
      {
        message:
          'WHMCS billing, reseller, and multi-tenant features are disabled in Individual Server Mode. Switch to Business Mode in Settings to enable them.'
      },
      403
    )
  }
  return null
}

export function resolveTenantScope(ctx: CloudRequestContext, requestedTenantId?: string): string {
  if (!ctx.session) return ''
  if (ctx.session.role === 'admin') {
    if (ctx.state.panelSettings.panelMode === 'individual') {
      return requestedTenantId?.trim() || ctx.state.tenants[0]?.id || 'ten_personal'
    }
    return requestedTenantId?.trim() || ctx.state.tenants[0]?.id || 'ten_demo'
  }
  if (ctx.session.role === 'reseller') {
    const req = requestedTenantId?.trim()
    if (req && ctx.state.tenants.some((t) => t.id === req && t.resellerId === ctx.session!.resellerId)) {
      return req
    }
    return ctx.state.tenants.find((t) => t.resellerId === ctx.session!.resellerId)?.id || ''
  }
  return ctx.session.tenantId || ''
}

export function canAccessTenant(ctx: CloudRequestContext, tenantId: string): boolean {
  if (!ctx.session) return false
  if (ctx.session.role === 'admin') return true
  if (ctx.session.role === 'reseller') {
    return ctx.state.tenants.some((t) => t.id === tenantId && t.resellerId === ctx.session!.resellerId)
  }
  return ctx.session.tenantId === tenantId
}

export function resolveSafeSubpath(baseRoot: string, relPath = ''): string {
  mkdirSync(baseRoot, { recursive: true })
  const realBase = realpathSync(baseRoot)
  const cleanRel = relPath.replace(/^\/+/, '').replace(/\0/g, '')
  const candidate = resolve(realBase, cleanRel)
  if (candidate !== realBase && !candidate.startsWith(realBase + sep)) {
    throw new Error('Path traversal rejected')
  }
  if (existsSync(candidate)) {
    const realTarget = realpathSync(candidate)
    if (realTarget !== realBase && !realTarget.startsWith(realBase + sep)) {
      throw new Error('Symlink escape rejected')
    }
  }
  return candidate
}
