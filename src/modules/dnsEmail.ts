import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashPassword, randomId } from '../core/auth'
import { canAccessTenant, json, readBody, requireAuth, resolveTenantScope } from '../core/http'
import type { CloudModule, DnsRecord, DnsZone } from '../types'

export function renderBindZoneFile(zone: DnsZone): string {
  const lines = [
    `$ORIGIN ${zone.domain}.`,
    `$TTL 300`,
    `@ IN SOA ${zone.nameservers[0] || 'ns1.phxserv.cloud'}. hostmaster.${zone.domain}. (`,
    `  ${Math.floor(Date.now() / 1000)} ; serial`,
    `  3600 ; refresh`,
    `  900 ; retry`,
    `  604800 ; expire`,
    `  300 ) ; minimum`
  ]
  for (const ns of zone.nameservers) {
    lines.push(`@ IN NS ${ns.endsWith('.') ? ns : `${ns}.`}`)
  }
  for (const rec of zone.records) {
    const prio = rec.type === 'MX' || rec.type === 'SRV' ? `${rec.priority ?? 10} ` : ''
    const val = rec.type === 'TXT' ? `"${rec.value.replaceAll('"', '\\"')}"` : rec.value
    lines.push(`${rec.name} ${rec.ttl} IN ${rec.type} ${prio}${val}`)
  }
  return `${lines.join('\n')}\n`
}

function writeZoneArtifact(zone: DnsZone, workspaceRoot: string): string {
  const dnsDir = join(workspaceRoot, 'dns')
  mkdirSync(dnsDir, { recursive: true })
  const outPath = join(dnsDir, `${zone.domain}.zone`)
  writeFileSync(outPath, renderBindZoneFile(zone), 'utf8')
  return outPath
}

export const dnsEmailModule: CloudModule = {
  id: 'dns-email',
  name: 'DNS Zones & Email Server',
  version: '1.0.0',
  description: 'Authoritative BIND DNS zone/record manager and domain email mailbox management.',
  async handle(ctx) {
    // DNS ZONES
    if (ctx.pathname === '/api/dns/zones' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.dnsZones.filter((z) => canAccessTenant(ctx, z.tenantId)))
    }

    if (ctx.pathname === '/api/dns/zones' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        domain?: string
        ipAddress?: string
        nameservers?: string[]
      }>(ctx.request)
      const domain = body.domain?.trim().toLowerCase()
      if (!domain || !domain.includes('.')) return json({ message: 'Valid domain required' }, 400)
      if (ctx.state.dnsZones.some((z) => z.domain === domain)) {
        return json({ message: 'DNS zone already exists' }, 409)
      }
      const tenantId = resolveTenantScope(ctx, body.tenantId)
      const ip = body.ipAddress?.trim() || '127.0.0.1'
      const now = new Date().toISOString()
      const zone: DnsZone = {
        id: randomId('dns_', 6),
        tenantId,
        domain,
        nameservers:
          Array.isArray(body.nameservers) && body.nameservers.length > 0
            ? body.nameservers
            : ['ns1.phxserv.cloud', 'ns2.phxserv.cloud'],
        records: [
          { id: randomId('rec_', 5), type: 'A', name: '@', value: ip, ttl: 300 },
          { id: randomId('rec_', 5), type: 'CNAME', name: 'www', value: `${domain}.`, ttl: 300 },
          {
            id: randomId('rec_', 5),
            type: 'MX',
            name: '@',
            value: `mail.${domain}.`,
            ttl: 3600,
            priority: 10
          },
          { id: randomId('rec_', 5), type: 'TXT', name: '@', value: 'v=spf1 mx a ~all', ttl: 3600 }
        ],
        createdAt: now,
        updatedAt: now
      }
      const zoneFile = writeZoneArtifact(zone, ctx.workspaceRoot)
      ctx.state.dnsZones.unshift(zone)
      ctx.audit('dns.zone_create', domain)
      await ctx.save()
      return json({ ...zone, zoneFile, bindPreview: renderBindZoneFile(zone) }, 201)
    }

    const bindMatch = ctx.pathname.match(/^\/api\/dns\/zones\/([^/]+)\/bind$/)
    if (bindMatch && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(bindMatch[1])
      const zone = ctx.state.dnsZones.find((z) => z.id === id)
      if (!zone) return json({ message: 'DNS zone not found' }, 404)
      if (!canAccessTenant(ctx, zone.tenantId)) return json({ message: 'Forbidden' }, 403)
      return new Response(renderBindZoneFile(zone), {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' }
      })
    }

    const recAddMatch = ctx.pathname.match(/^\/api\/dns\/zones\/([^/]+)\/records$/)
    if (recAddMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(recAddMatch[1])
      const zone = ctx.state.dnsZones.find((z) => z.id === id)
      if (!zone) return json({ message: 'DNS zone not found' }, 404)
      if (!canAccessTenant(ctx, zone.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<Partial<DnsRecord>>(ctx.request)
      if (!body.type || !body.name?.trim() || !body.value?.trim()) {
        return json({ message: 'type, name, value required' }, 400)
      }
      const record: DnsRecord = {
        id: randomId('rec_', 5),
        type: body.type,
        name: body.name.trim(),
        value: body.value.trim(),
        ttl: Number(body.ttl || 300),
        priority: body.priority !== undefined ? Number(body.priority) : undefined
      }
      zone.records.push(record)
      zone.updatedAt = new Date().toISOString()
      writeZoneArtifact(zone, ctx.workspaceRoot)
      ctx.audit('dns.record_add', `${zone.domain} ${record.type} ${record.name}`)
      await ctx.save()
      return json(zone, 201)
    }

    const recDelMatch = ctx.pathname.match(/^\/api\/dns\/zones\/([^/]+)\/records\/([^/]+)$/)
    if (recDelMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(recDelMatch[1])
      const recId = decodeURIComponent(recDelMatch[2])
      const zone = ctx.state.dnsZones.find((z) => z.id === id)
      if (!zone) return json({ message: 'DNS zone not found' }, 404)
      if (!canAccessTenant(ctx, zone.tenantId)) return json({ message: 'Forbidden' }, 403)
      zone.records = zone.records.filter((r) => r.id !== recId)
      zone.updatedAt = new Date().toISOString()
      writeZoneArtifact(zone, ctx.workspaceRoot)
      ctx.audit('dns.record_delete', `${zone.domain}:${recId}`)
      await ctx.save()
      return json(zone)
    }

    const zoneDelMatch = ctx.pathname.match(/^\/api\/dns\/zones\/([^/]+)$/)
    if (zoneDelMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(zoneDelMatch[1])
      const idx = ctx.state.dnsZones.findIndex((z) => z.id === id)
      if (idx === -1) return json({ message: 'DNS zone not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.dnsZones[idx].tenantId)) return json({ message: 'Forbidden' }, 403)
      const [removed] = ctx.state.dnsZones.splice(idx, 1)
      ctx.audit('dns.zone_delete', removed.domain)
      await ctx.save()
      return json({ ok: true })
    }

    // EMAIL ACCOUNTS
    if (ctx.pathname === '/api/email/accounts' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(
        ctx.state.emailAccounts
          .filter((e) => canAccessTenant(ctx, e.tenantId))
          .map(({ passwordHash: _p, ...safe }) => safe)
      )
    }

    if (ctx.pathname === '/api/email/accounts' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        address?: string
        password?: string
        quotaMb?: number
        forwardTo?: string
      }>(ctx.request)
      const address = body.address?.trim().toLowerCase() || ''
      if (!address.includes('@') || !address.split('@')[1]?.includes('.')) {
        return json({ message: 'Valid email address (user@domain.tld) required' }, 400)
      }
      if (ctx.state.emailAccounts.some((e) => e.address === address)) {
        return json({ message: 'Email mailbox already exists' }, 409)
      }
      const domain = address.split('@')[1]
      const tenantId = resolveTenantScope(ctx, body.tenantId)
      const mailbox = {
        id: randomId('mail_', 6),
        tenantId,
        domain,
        address,
        passwordHash: hashPassword(body.password || 'mail12345'),
        quotaMb: Number(body.quotaMb || 1024),
        forwardTo: body.forwardTo?.trim() || undefined,
        status: 'active' as const,
        createdAt: new Date().toISOString()
      }
      ctx.state.emailAccounts.unshift(mailbox)
      ctx.audit('email.create', address)
      await ctx.save()
      const { passwordHash: _p, ...safe } = mailbox
      return json(safe, 201)
    }

    const mailMatch = ctx.pathname.match(/^\/api\/email\/accounts\/([^/]+)$/)
    if (mailMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(mailMatch[1])
      const idx = ctx.state.emailAccounts.findIndex((e) => e.id === id)
      if (idx === -1) return json({ message: 'Mailbox not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.emailAccounts[idx].tenantId)) return json({ message: 'Forbidden' }, 403)
      const [removed] = ctx.state.emailAccounts.splice(idx, 1)
      ctx.audit('email.delete', removed.address)
      await ctx.save()
      return json({ ok: true })
    }

    return null
  }
}
