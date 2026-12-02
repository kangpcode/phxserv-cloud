import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { CloudEnv, CloudUser, UserRole } from '../types'

export const CLOUD_SESSION_COOKIE = 'phx_cloud_session'
const SESSION_TTL_MS = 24 * 60 * 60 * 1000

export function randomId(prefix = '', bytes = 12): string {
  return `${prefix}${randomBytes(bytes).toString('hex')}`
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 32).toString('hex')
  return `scrypt:${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, expectedHex] = storedHash.split(':')
    if (!salt || !expectedHex) return false
    const actual = scryptSync(password, salt, 32)
    const expected = Buffer.from(expectedHex, 'hex')
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  }
  return false
}

function getSecret(env: CloudEnv): string {
  return env.CLOUD_SESSION_SECRET?.trim() || env.CLOUD_ADMIN_PASS?.trim() || 'phx-cloud-dev-secret'
}

export interface CloudSession {
  userId: string
  username: string
  role: UserRole
  tenantId?: string
  resellerId?: string
  exp: number
}

export function signSession(user: CloudUser, env: CloudEnv): string {
  const payload: CloudSession = {
    userId: user.id,
    username: user.username,
    role: user.role,
    tenantId: user.tenantId,
    resellerId: user.resellerId,
    exp: Date.now() + SESSION_TTL_MS
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', getSecret(env)).update(encoded).digest('base64url')
  return `${encoded}.${sig}`
}

export function verifySession(token: string | undefined, env: CloudEnv): CloudSession | null {
  if (!token) return null
  const [encoded, sig] = token.split('.')
  if (!encoded || !sig) return null
  const expected = createHmac('sha256', getSecret(env)).update(encoded).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as CloudSession
    if (!parsed?.userId || !parsed.role || parsed.exp <= Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {}
  const out: Record<string, string> = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
  }
  return out
}

export function sessionCookieHeader(token: string, isHttps: boolean, maxAge = 86400): string {
  const attrs = [
    `${CLOUD_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ]
  if (isHttps) attrs.push('Secure')
  return attrs.join('; ')
}
