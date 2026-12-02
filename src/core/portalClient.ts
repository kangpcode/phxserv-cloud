import os from 'node:os'
import type { CloudState } from '../types'

function headersFor(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (apiKey.trim()) {
    headers['X-API-Key'] = apiKey.trim()
    headers['Authorization'] = `Bearer ${apiKey.trim()}`
  }
  return headers
}

async function portalFetch(
  state: CloudState,
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: any }> {
  const base = state.portal.apiUrl.replace(/\/+$/, '')
  const url = `${base}${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    ...init,
    headers: {
      ...headersFor(state.portal.apiKey),
      ...(init.headers || {})
    }
  })
  const json = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data: json }
}

export async function pingPortal(state: CloudState) {
  return portalFetch(state, '/api/app/ping', { method: 'GET' })
}

export async function syncSoftwareCatalogFromPortal(state: CloudState): Promise<{
  synced: number
  errors: string[]
}> {
  const platformOS = os.platform() === 'darwin' ? 'mac' : os.platform() === 'win32' ? 'win' : 'linux'
  const platformArch = os.arch() === 'arm64' ? 'arm' : 'x86'
  let synced = 0
  const errors: string[] = []

  for (const svc of state.services) {
    try {
      const res = await portalFetch(state, '/api/version/fetch', {
        method: 'POST',
        body: JSON.stringify({ app: svc.app, os: platformOS, arch: platformArch })
      })
      if (res.ok && Array.isArray(res.data?.data) && res.data.data.length > 0) {
        svc.availableVersions = res.data.data
        synced++
      } else if (!res.ok) {
        errors.push(`${svc.app}: HTTP ${res.status}`)
      }
    } catch (err: any) {
      errors.push(`${svc.app}: ${err?.message || 'fetch failed'}`)
    }
  }

  state.portal.lastSyncAt = new Date().toISOString()
  return { synced, errors }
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

export async function syncPluginsFromPortal(state: CloudState) {
  const res = await portalFetch(state, '/api/cloud/plugins', { method: 'GET' })
  if (res.ok && Array.isArray(res.data?.data)) {
    const incoming = res.data.data as Array<{
      id: string
      slug: string
      name: string
      category: string
      version: string
      tier: 'free' | 'pro' | 'enterprise'
      description: string
    }>
    for (const item of incoming) {
      const existing = state.plugins.find((p) => p.slug === item.slug)
      if (existing) {
        existing.name = item.name
        existing.category = item.category
        existing.version = item.version
        existing.tier = item.tier
        existing.description = item.description
      } else {
        state.plugins.push({
          id: item.id,
          slug: item.slug,
          name: item.name,
          category: item.category,
          version: item.version,
          tier: item.tier,
          description: item.description,
          installed: false,
          enabled: false,
          config: {}
        })
      }
    }
  }
  return res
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
  return portalFetch(state, '/api/app/check_update', {
    method: 'POST',
    body: JSON.stringify({
      currentVersion: state.panelSettings.panelVersion,
      os: os.platform() === 'darwin' ? 'mac' : os.platform() === 'win32' ? 'win' : 'linux',
      arch: os.arch() === 'arm64' ? 'arm64' : 'x64'
    })
  })
}
