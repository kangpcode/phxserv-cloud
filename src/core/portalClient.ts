import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
import type { CloudState, InstalledCloudPlugin, ManagedServiceItem } from '../types'

export function compareCloudSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0)
  const pb = b.replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0
    const db = pb[i] ?? 0
    if (da > db) return 1
    if (da < db) return -1
  }
  return 0
}

function majorMinor(ver: string): string {
  const clean = ver.replace(/^v/i, '')
  const parts = clean.split('.')
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : clean
}

function headersFor(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (apiKey.trim()) {
    headers['X-API-Key'] = apiKey.trim()
    headers['Authorization'] = `Bearer ${apiKey.trim()}`
  }
  return headers
}

export const PRIMARY_PORTAL_URL = 'https://portal-phxserv.vercel.app'
export const FALLBACK_PORTAL_URL = 'https://api-phxserv.pcode.my.id'

function resolvePortalEndpoints(configuredUrl?: string): string[] {
  const raw = (configuredUrl || PRIMARY_PORTAL_URL).trim().replace(/\/+$/, '')
  const out = [raw]
  // Only fall back across official Portal hosts; keep custom test/private URLs isolated.
  if (raw === PRIMARY_PORTAL_URL || raw === FALLBACK_PORTAL_URL) {
    for (const alt of [PRIMARY_PORTAL_URL, FALLBACK_PORTAL_URL]) {
      if (!out.includes(alt)) out.push(alt)
    }
  }
  return out
}

async function singlePortalFetch(
  baseUrl: string,
  path: string,
  apiKey: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: any }> {
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        ...headersFor(apiKey),
        ...(init.headers || {})
      }
    })
    const json = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data: json }
  } catch (err: any) {
    return { ok: false, status: 0, data: { message: err?.message || 'Portal fetch failed' } }
  } finally {
    clearTimeout(timer)
  }
}

async function portalFetch(
  state: CloudState,
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: any; endpointUsed?: string }> {
  const endpoints = resolvePortalEndpoints(state.portal.apiUrl)
  const key = state.portal.apiKey || ''
  let lastRes: { ok: boolean; status: number; data: any; endpointUsed?: string } = {
    ok: false,
    status: 0,
    data: { message: 'Portal fetch failed' }
  }

  for (const base of endpoints) {
    let res = await singlePortalFetch(base, path, key, init)
    if (res.status === 401 && key.trim()) {
      res = await singlePortalFetch(base, path, '', init)
    }
    lastRes = { ...res, endpointUsed: base }
    if (res.ok || (res.status > 0 && res.status < 500 && res.status !== 404)) {
      return lastRes
    }
  }
  return lastRes
}

export function refreshServiceUpdateFlags(svc: ManagedServiceItem): void {
  svc.availableVersions.sort((a, b) => compareCloudSemver(b.version, a.version))
  const top = svc.availableVersions[0]?.version
  svc.latestAvailableVersion = top || svc.installedVersion
  svc.updateAvailable = Boolean(top && compareCloudSemver(top, svc.installedVersion) > 0)
}

export function mergeIncomingVersionsIntoService(
  svc: ManagedServiceItem,
  incoming: Array<{ version: string; mVersion?: string; url: string }>,
  autoAdd = true
): Array<{ version: string; mVersion: string; url: string }> {
  const newlyDiscovered: Array<{ version: string; mVersion: string; url: string }> = []
  for (const raw of incoming) {
    if (!raw?.version || !raw?.url) continue
    const ver = raw.version.trim()
    const item = {
      version: ver,
      mVersion: raw.mVersion?.trim() || majorMinor(ver),
      url: raw.url.trim()
    }
    const existingIdx = svc.availableVersions.findIndex((v) => v.version === ver)
    if (existingIdx >= 0) {
      if (autoAdd) svc.availableVersions[existingIdx] = item
    } else {
      newlyDiscovered.push(item)
      if (autoAdd) {
        svc.availableVersions.push(item)
      }
    }
  }
  refreshServiceUpdateFlags(svc)
  return newlyDiscovered
}

async function fetchDirectUpstreamForApp(
  app: string,
  arch: 'x86' | 'arm'
): Promise<Array<{ version: string; mVersion: string; url: string }>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    if (app === 'nodejs') {
      const res = await fetch('https://nodejs.org/dist/index.json', { signal: controller.signal })
      if (!res.ok) return []
      const list = (await res.json()) as Array<{ version: string; lts: string | false }>
      const lts = list.find((r) => Boolean(r.lts)) || list[0]
      if (!lts) return []
      const ver = lts.version.replace(/^v/i, '')
      return [
        {
          version: ver,
          mVersion: majorMinor(ver),
          url: `https://nodejs.org/dist/v${ver}/node-v${ver}-linux-${arch === 'arm' ? 'arm64' : 'x64'}.tar.xz`
        }
      ]
    }
    if (app === 'golang') {
      const res = await fetch('https://go.dev/dl/?mode=json', { signal: controller.signal })
      if (!res.ok) return []
      const list = (await res.json()) as Array<{ version: string; stable: boolean }>
      const st = list.find((r) => r.stable) || list[0]
      if (!st) return []
      const ver = st.version.replace(/^go/i, '')
      return [
        {
          version: ver,
          mVersion: majorMinor(ver),
          url: `https://go.dev/dl/go${ver}.linux-${arch === 'arm' ? 'arm64' : 'amd64'}.tar.gz`
        }
      ]
    }
    if (app === 'composer') {
      const res = await fetch('https://getcomposer.org/versions', { signal: controller.signal })
      if (!res.ok) return []
      const data = (await res.json()) as { stable?: Array<{ version: string }> }
      const ver = data.stable?.[0]?.version?.replace(/^v/i, '')
      if (!ver) return []
      return [
        {
          version: ver,
          mVersion: majorMinor(ver),
          url: `https://getcomposer.org/download/${ver}/composer.phar`
        }
      ]
    }
    const ghRepos: Record<string, string> = {
      caddy: 'caddyserver/caddy',
      frankenphp: 'dunglas/frankenphp',
      'cloudflare-tunnel': 'cloudflare/cloudflared'
    }
    if (ghRepos[app]) {
      const res = await fetch(`https://api.github.com/repos/${ghRepos[app]}/releases/latest`, {
        signal: controller.signal,
        headers: { 'user-agent': 'PhoeniXServ-Cloud/1.1.3' }
      })
      if (!res.ok) return []
      const rel = (await res.json()) as {
        tag_name?: string
        assets?: Array<{ name?: string; browser_download_url?: string }>
      }
      const ver = (rel.tag_name || '').replace(/^v/i, '')
      if (!ver) return []
      const archTokens = arch === 'arm' ? ['arm64', 'aarch64'] : ['amd64', 'x86_64', 'x64']
      const asset = (rel.assets || []).find((a) => {
        const low = (a.name || '').toLowerCase()
        return (
          low.includes('linux') &&
          !low.endsWith('.deb') &&
          !low.endsWith('.rpm') &&
          !low.endsWith('.sig') &&
          !low.endsWith('.sha256') &&
          archTokens.some((tok) => low.includes(tok))
        )
      })
      if (!asset?.browser_download_url) return []
      return [{ version: ver, mVersion: majorMinor(ver), url: asset.browser_download_url }]
    }

    const eolProducts = ['php', 'nginx', 'apache', 'mysql', 'mariadb', 'postgresql', 'mongodb', 'redis', 'python']
    if (eolProducts.includes(app)) {
      const res = await fetch(`https://endoflife.date/api/${app}.json`, { signal: controller.signal })
      if (!res.ok) return []
      const cycles = (await res.json()) as Array<{ latest?: string }>
      const ver = cycles[0]?.latest?.trim()
      if (!ver) return []
      const mVer = majorMinor(ver)
      let url = `https://nginx.org/download/nginx-${ver}.tar.gz`
      if (app === 'php') {
        url = `https://dl.static-php.dev/static-php-cli/bulk/php-${ver}-fpm-linux-${arch === 'arm' ? 'aarch64' : 'x86_64'}.tar.gz`
      } else if (app === 'apache') {
        url = `https://archive.apache.org/dist/httpd/httpd-${ver}.tar.gz`
      } else if (app === 'mysql') {
        url = `https://dev.mysql.com/get/Downloads/MySQL-${mVer}/mysql-${ver}-linux-glibc2.28-${arch === 'arm' ? 'aarch64' : 'x86_64'}.tar.xz`
      } else if (app === 'mariadb') {
        url = `https://archive.mariadb.org/mariadb-${ver}/bintar-linux-systemd-x86_64/mariadb-${ver}-linux-systemd-x86_64.tar.gz`
      } else if (app === 'postgresql') {
        url = `https://ftp.postgresql.org/pub/source/v${ver}/postgresql-${ver}.tar.gz`
      } else if (app === 'mongodb') {
        url = `https://fastdl.mongodb.org/linux/mongodb-linux-${arch === 'arm' ? 'aarch64' : 'x86_64'}-ubuntu2404-${ver}.tgz`
      } else if (app === 'redis') {
        url = `https://github.com/redis/redis/archive/refs/tags/${ver}.tar.gz`
      } else if (app === 'python') {
        url = `https://www.python.org/ftp/python/${ver}/Python-${ver}.tgz`
      }
      return [{ version: ver, mVersion: mVer, url }]
    }
    return []
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

export async function pingPortal(state: CloudState) {
  return portalFetch(state, '/api/app/ping', { method: 'GET' })
}

export async function detectAndSyncSoftwareCatalog(
  state: CloudState,
  options: { autoAdd?: boolean; includeUpstreamFallback?: boolean } = {}
): Promise<{
  ok: boolean
  synced: number
  autoAddedCount: number
  newVersions: Array<{ app: string; version: string; url: string; source: 'portal' | 'upstream' }>
  upgradableServices: Array<{ id: string; app: string; installedVersion: string; latestVersion: string }>
  errors: string[]
}> {
  const autoAdd = options.autoAdd !== false
  const includeUpstream = options.includeUpstreamFallback !== false
  const platformOS = os.platform() === 'darwin' ? 'mac' : os.platform() === 'win32' ? 'win' : 'linux'
  const platformArch: 'x86' | 'arm' = os.arch() === 'arm64' ? 'arm' : 'x86'

  let synced = 0
  const newVersions: Array<{ app: string; version: string; url: string; source: 'portal' | 'upstream' }> = []
  const errors: string[] = []

  for (const svc of state.services) {
    let portalGotAny = false
    const res = await portalFetch(state, '/api/version/fetch', {
      method: 'POST',
      body: JSON.stringify({ app: svc.app, os: platformOS, arch: platformArch })
    })
    if (res.ok && Array.isArray(res.data?.data) && res.data.data.length > 0) {
      portalGotAny = true
      synced++
      const added = mergeIncomingVersionsIntoService(svc, res.data.data, autoAdd)
      for (const a of added) {
        newVersions.push({ app: svc.app, version: a.version, url: a.url, source: 'portal' })
      }
    } else if (!res.ok && res.status !== 0) {
      errors.push(`${svc.app}: Portal HTTP ${res.status}`)
    }

    if (includeUpstream && !portalGotAny) {
      const upstreamItems = await fetchDirectUpstreamForApp(svc.app, platformArch)
      if (upstreamItems.length > 0) {
        synced++
        const added = mergeIncomingVersionsIntoService(svc, upstreamItems, autoAdd)
        for (const a of added) {
          newVersions.push({ app: svc.app, version: a.version, url: a.url, source: 'upstream' })
        }
      }
    } else {
      refreshServiceUpdateFlags(svc)
    }
  }

  const now = new Date().toISOString()
  state.portal.lastSyncAt = now
  state.panelSettings.lastAutoCheckAt = now

  const upgradableServices = state.services
    .filter((s) => s.updateAvailable && s.latestAvailableVersion)
    .map((s) => ({
      id: s.id,
      app: s.app,
      installedVersion: s.installedVersion,
      latestVersion: s.latestAvailableVersion!
    }))

  return {
    ok: synced > 0 || errors.length === 0,
    synced,
    autoAddedCount: autoAdd ? newVersions.length : 0,
    newVersions,
    upgradableServices,
    errors
  }
}

export async function syncSoftwareCatalogFromPortal(state: CloudState) {
  return detectAndSyncSoftwareCatalog(state, {
    autoAdd: state.panelSettings.autoAddNewVersions !== false,
    includeUpstreamFallback: true
  })
}

export async function verifyLicenseWithPortal(state: CloudState) {
  const res = await portalFetch(state, '/api/cloud/license/verify', {
    method: 'POST',
    body: JSON.stringify({
      nodeUuid: state.portal.nodeUuid,
      license: state.portal.licenseCode
    })
  })
  if (res.ok && res.data?.data) {
    state.portal.entitlement = {
      ...state.portal.entitlement,
      ...res.data.data
    }
    if (res.data.data.license) {
      state.portal.licenseCode = res.data.data.license
    }
  }
  return res
}

export async function requestActivationFromPortal(state: CloudState, message: string) {
  return portalFetch(state, '/api/app/active_code_request', {
    method: 'POST',
    body: JSON.stringify({
      uuid: state.portal.nodeUuid,
      message
    })
  })
}

export async function activateLicenseWithPortal(state: CloudState, licenseCode?: string) {
  const code = (licenseCode ?? state.portal.licenseCode ?? '').trim()
  if (!code) {
    return { ok: false, status: 400, data: { message: 'License code is required' } }
  }
  state.portal.licenseCode = code
  const activateRes = await portalFetch(state, '/api/app/license_activate', {
    method: 'POST',
    body: JSON.stringify({
      uuid: state.portal.nodeUuid,
      license: code
    })
  })
  const verifyRes = await verifyLicenseWithPortal(state)
  return {
    ok: Boolean(activateRes.ok || verifyRes.ok),
    status: verifyRes.status || activateRes.status,
    data: verifyRes.data || activateRes.data,
    activate: activateRes.data,
    entitlement: state.portal.entitlement
  }
}

export async function fetchPaymentInfoFromPortal(state: CloudState) {
  return portalFetch(state, '/api/app/payment_info', { method: 'GET' })
}

export async function submitCloudPaymentRequest(
  state: CloudState,
  payload: {
    plan?: string
    method?: string
    account_id?: string
    amount?: string
    sender_name?: string
    proof_url?: string
    note?: string
  }
) {
  return portalFetch(state, '/api/cloud/payment_request', {
    method: 'POST',
    body: JSON.stringify({
      uuid: state.portal.nodeUuid,
      plan: payload.plan || 'pro',
      method: payload.method || 'qris',
      account_id: payload.account_id,
      amount: payload.amount,
      sender_name: payload.sender_name,
      proof_url: payload.proof_url,
      note: payload.note
    })
  })
}

export async function syncPluginsFromPortal(state: CloudState) {
  const res = await portalFetch(state, '/api/cloud/plugins', { method: 'GET' })
  let added = 0
  let updated = 0
  let autoUpdated = 0
  const now = new Date().toISOString()
  if (res.ok && Array.isArray(res.data?.data)) {
    const incoming = res.data.data as Array<{
      id?: string
      slug: string
      name: string
      category: string
      version: string
      tier?: 'free' | 'pro' | 'enterprise'
      description?: string
      author?: string
      downloadUrl?: string
      checksumSha256?: string
      config?: Record<string, unknown>
    }>
    for (const item of incoming) {
      if (!item?.slug) continue
      const existing = state.plugins.find((p) => p.slug === item.slug)
      const incomingVersion = item.version || '1.0.0'
      if (existing) {
        existing.name = item.name || existing.name
        existing.category = item.category || existing.category
        existing.tier = item.tier || existing.tier
        existing.description = item.description || existing.description
        if (item.author) existing.author = item.author
        if (item.downloadUrl) existing.downloadUrl = item.downloadUrl
        if (item.checksumSha256) existing.checksumSha256 = item.checksumSha256
        existing.source = 'portal'
        existing.lastSyncedAt = now
        existing.latestVersion = incomingVersion
        if (!existing.installed) {
          existing.version = incomingVersion
          existing.updateAvailable = false
        } else {
          existing.updateAvailable = compareCloudSemver(incomingVersion, existing.version) > 0
          if (
            state.panelSettings.autoUpdatePlugins &&
            existing.updateAvailable &&
            existing.enabled &&
            (existing.tier === 'free' || state.portal.entitlement.proPluginsEnabled)
          ) {
            existing.version = incomingVersion
            existing.updateAvailable = false
            autoUpdated++
          }
        }
        updated++
      } else {
        state.plugins.push({
          id: item.id || `cp-${item.slug}`,
          slug: item.slug,
          name: item.name || item.slug,
          category: item.category || 'utility',
          version: incomingVersion,
          latestVersion: incomingVersion,
          updateAvailable: false,
          tier: item.tier || 'free',
          description: item.description || 'Portal cloud plugin',
          author: item.author || 'PhoeniXServ Portal',
          source: 'portal',
          downloadUrl: item.downloadUrl,
          checksumSha256: item.checksumSha256,
          lastSyncedAt: now,
          installed: false,
          enabled: false,
          config: item.config || {}
        })
        added++
      }
    }
  }

  // Sync portal announcement/news into the cloud panel (single source of truth = Portal)
  try {
    const annRes = await portalFetch(state, '/api/cloud/announcement')
    const ann = annRes?.data?.data
    if (ann && ann.id && !state.announcements.some((a) => a.id === ann.id)) {
      const lvl = ann.level === 'warn' ? 'warn' : ann.level === 'maintenance' ? 'maintenance' : 'info'
      state.announcements.unshift({
        id: String(ann.id),
        title: String(ann.title || 'Pengumuman'),
        level: lvl,
        body: String(ann.body || ''),
        published: ann.published !== false,
        createdAt: String(ann.publishedAt || new Date().toISOString())
      })
      state.announcements = state.announcements.slice(0, 50)
    } else if (ann && ann.id) {
      const existing = state.announcements.find((a) => a.id === ann.id)
      if (existing) {
        existing.title = String(ann.title || existing.title)
        existing.body = String(ann.body || existing.body)
        existing.published = ann.published !== false
      }
    }
  } catch {
    // announcement sync is best-effort
  }
  return { ...res, added, updated, autoUpdated }
}

export async function downloadPluginFromPortal(
  state: CloudState,
  plugin: InstalledCloudPlugin,
  workspaceRoot: string
): Promise<{
  ok: boolean
  source: 'portal' | 'url' | 'local-manifest'
  artifactPath: string
  sha256: string
  version: string
  message?: string
}> {
  const pluginDir = join(workspaceRoot, 'plugins', plugin.slug)
  mkdirSync(pluginDir, { recursive: true })
  const manifestPath = join(pluginDir, 'manifest.json')
  const now = new Date().toISOString()

  let downloadSource: 'portal' | 'url' | 'local-manifest' = 'local-manifest'
  let payloadData: Record<string, unknown> | null = null
  let packageRaw: string | null = null

  // 1. Try direct downloadUrl if configured (e.g. CDN or Portal bundle URL)
  if (plugin.downloadUrl && /^https?:\/\//i.test(plugin.downloadUrl)) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const res = await fetch(plugin.downloadUrl, {
        signal: controller.signal,
        headers: headersFor(state.portal.apiKey || '')
      })
      if (res.ok) {
        packageRaw = await res.text()
        downloadSource = 'url'
      }
    } catch {
      // fall through to portal API
    } finally {
      clearTimeout(timer)
    }
  }

  // 2. Try Portal Cloud Plugin Download / Detail API
  if (!packageRaw) {
    const dlRes = await portalFetch(
      state,
      `/api/cloud/plugins/${encodeURIComponent(plugin.slug)}/download`,
      {
        method: 'POST',
        body: JSON.stringify({
          nodeUuid: state.portal.nodeUuid,
          license: state.portal.licenseCode || undefined,
          version: plugin.latestVersion || plugin.version
        })
      }
    )
    if (dlRes.ok && dlRes.data?.data) {
      payloadData = dlRes.data.data
      downloadSource = 'portal'
      if (typeof dlRes.data.data.bundle === 'string') {
        packageRaw = dlRes.data.data.bundle
      } else {
        packageRaw = JSON.stringify(dlRes.data.data, null, 2)
      }
    } else {
      const infoRes = await portalFetch(state, `/api/cloud/plugins/${encodeURIComponent(plugin.slug)}`, {
        method: 'GET'
      })
      if (infoRes.ok && infoRes.data?.data) {
        payloadData = infoRes.data.data
        downloadSource = 'portal'
        packageRaw = JSON.stringify(infoRes.data.data, null, 2)
      }
    }
  }

  if (packageRaw && plugin.checksumSha256) {
    const actualSha = createHash('sha256').update(packageRaw).digest('hex')
    if (actualSha.toLowerCase() !== plugin.checksumSha256.toLowerCase()) {
      return {
        ok: false,
        source: downloadSource,
        artifactPath: manifestPath,
        sha256: actualSha,
        version: plugin.latestVersion || plugin.version,
        message: 'Plugin package SHA-256 checksum mismatch'
      }
    }
  }

  const resolvedVersion = String(
    payloadData?.version || plugin.latestVersion || plugin.version
  )

  const manifestObj = {
    id: plugin.id,
    slug: plugin.slug,
    name: plugin.name,
    category: plugin.category,
    version: resolvedVersion,
    tier: plugin.tier,
    source: downloadSource,
    portalApiUrl: state.portal.apiUrl,
    downloadedAt: now,
    config: plugin.config || {},
    payload: payloadData || undefined
  }
  const manifestJson = JSON.stringify(manifestObj, null, 2)
  writeFileSync(manifestPath, manifestJson, 'utf8')

  if (packageRaw && downloadSource !== 'local-manifest') {
    writeFileSync(join(pluginDir, 'package.bundle'), packageRaw, 'utf8')
  }

  const sha256 = createHash('sha256').update(packageRaw || manifestJson).digest('hex')
  plugin.version = resolvedVersion
  plugin.latestVersion = resolvedVersion
  plugin.updateAvailable = false
  plugin.artifactPath = manifestPath
  plugin.checksumSha256 = plugin.checksumSha256 || sha256
  if (downloadSource !== 'local-manifest') {
    plugin.source = 'portal'
  }
  plugin.lastSyncedAt = now

  return {
    ok: true,
    source: downloadSource,
    artifactPath: manifestPath,
    sha256,
    version: resolvedVersion
  }
}

export async function sendNodeHeartbeatToPortal(state: CloudState) {
  const res = await portalFetch(state, '/api/cloud/heartbeat', {
    method: 'POST',
    body: JSON.stringify({
      nodeUuid: state.portal.nodeUuid,
      hostname: state.panelSettings.hostname,
      panelVersion: state.panelSettings.panelVersion,
      os: os.platform(),
      arch: os.arch(),
      cpuCores: os.cpus().length,
      memoryMb: Math.round(os.totalmem() / 1024 / 1024),
      tenantsCount: state.tenants.length,
      sitesCount: state.sites.length,
      licenseCode: state.portal.licenseCode || undefined
    })
  })
  if (res.ok) {
    state.portal.lastHeartbeatAt = new Date().toISOString()
  }
  return res
}

export async function checkPanelUpdateWithPortal(state: CloudState) {
  // Cloud panel versions are independent from the desktop app line; use the cloud-specific
  // endpoint so the panel compares only against cloud releases (never the app's 2.x line).
  const res = await portalFetch(state, '/api/cloud/check_update', {
    method: 'POST',
    body: JSON.stringify({
      currentVersion: state.panelSettings.panelVersion,
      channel: 'stable'
    })
  })
  if (res.ok && res.data?.data?.version) {
    const latest = String(res.data.data.version).replace(/^v/i, '')
    state.panelSettings.latestPanelVersion = latest
    state.panelSettings.panelUpdateAvailable =
      compareCloudSemver(latest, state.panelSettings.panelVersion) > 0
    state.panelSettings.panelUpdateUrl = res.data.data.releaseUrl || res.data.data.downloadUrl
    state.panelSettings.lastAutoCheckAt = new Date().toISOString()
    return res
  }

  // Fallback to GitHub releases check if Portal is offline.
  // Only consider cloud panel tags (phxserv-cloud-v*), never the desktop app tags.
  try {
    const gh = await fetch('https://api.github.com/repos/kangpcode/phoenixserv/releases?per_page=60', {
      headers: { 'user-agent': `PhoeniXServ-Cloud/${state.panelSettings.panelVersion}` }
    })
    if (gh.ok) {
      const list = (await gh.json()) as Array<{ tag_name?: string; html_url?: string }>
      const cloudRel = list
        .filter((r) => /^phxserv-cloud-v/i.test(r.tag_name || ''))
        .map((r) => ({
          version: (r.tag_name || '').replace(/^phxserv-cloud-v/i, ''),
          html_url: r.html_url || ''
        }))
        .sort((a, b) => compareCloudSemver(b.version, a.version))[0]
      if (cloudRel?.version) {
        const latest = cloudRel.version.replace(/^v/i, '')
        const updateAvailable = compareCloudSemver(latest, state.panelSettings.panelVersion) > 0
        state.panelSettings.latestPanelVersion = latest
        state.panelSettings.panelUpdateAvailable = updateAvailable
        state.panelSettings.panelUpdateUrl = cloudRel.html_url
        state.panelSettings.lastAutoCheckAt = new Date().toISOString()
        return {
          ok: true,
          status: 200,
          data: {
            code: 200,
            data: {
              currentVersion: state.panelSettings.panelVersion,
              version: latest,
              updateAvailable,
              releaseUrl: cloudRel.html_url,
              source: 'github-fallback'
            }
          }
        }
      }
    }
  } catch {
    // ignore offline fallback failure
  }
  return res
}

export async function autoSyncAllWithPortal(state: CloudState) {
  const [updateRes, licRes, catalogRes, pluginsRes, hbRes] = await Promise.all([
    checkPanelUpdateWithPortal(state),
    verifyLicenseWithPortal(state),
    detectAndSyncSoftwareCatalog(state, {
      autoAdd: state.panelSettings.autoAddNewVersions !== false,
      includeUpstreamFallback: true
    }),
    syncPluginsFromPortal(state),
    sendNodeHeartbeatToPortal(state)
  ])
  return {
    ok: Boolean(updateRes.ok || catalogRes.ok || pluginsRes.ok),
    panelUpdate: {
      currentVersion: state.panelSettings.panelVersion,
      latestVersion: state.panelSettings.latestPanelVersion || state.panelSettings.panelVersion,
      updateAvailable: Boolean(state.panelSettings.panelUpdateAvailable),
      url: state.panelSettings.panelUpdateUrl
    },
    license: state.portal.entitlement,
    catalog: catalogRes,
    plugins: {
      added: pluginsRes.added,
      updated: pluginsRes.updated,
      autoUpdated: pluginsRes.autoUpdated || 0,
      total: state.plugins.length
    },
    heartbeatOk: hbRes.ok
  }
}
