import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashPassword, randomId } from '../core/auth'
import { computeDirectorySizeMb } from '../core/executor'
import {
  canAccessTenant,
  html,
  json,
  readBody,
  requireAdmin,
  requireAdminOrReseller,
  requireAuth,
  requireBusinessMode
} from '../core/http'
import type { CloudModule, HostingPlan, ResellerProfile, TenantClient, WebsiteSite } from '../types'
import { generateVhostConfig } from './hosting'

function provisionForInvoice(
  ctx: Parameters<CloudModule['handle']>[0],
  invoiceId: string,
  paymentMethod = 'Manual / Gateway'
) {
  const inv = ctx.state.invoices.find((i) => i.id === invoiceId)
  if (!inv) return null
  const wasUnpaid = inv.status !== 'paid'
  const now = new Date().toISOString()
  inv.status = 'paid'
  inv.paidAt = now
  inv.paymentMethod = paymentMethod

  const tenant = ctx.state.tenants.find((t) => t.id === inv.tenantId)
  if (wasUnpaid && tenant?.resellerId) {
    const reseller = ctx.state.resellers.find((r) => r.id === tenant.resellerId)
    if (reseller) {
      const commission = Math.round(((inv.total * reseller.commissionPct) / 100) * 100) / 100
      reseller.walletBalance = Math.round((reseller.walletBalance + commission) * 100) / 100
      reseller.updatedAt = now
    }
  }
  if (tenant && tenant.status === 'suspended') {
    const stillOverdue = ctx.state.invoices.some(
      (other) => other.tenantId === tenant.id && other.id !== inv.id && other.status === 'overdue'
    )
    if (!stillOverdue) {
      tenant.status = 'active'
      tenant.updatedAt = now
      for (const s of ctx.state.sites) {
        if (s.tenantId === tenant.id) s.status = 'active'
      }
    }
  }

  let provisionedSite: WebsiteSite | null = null
  if (inv.orderId) {
    const order = ctx.state.orders.find((o) => o.id === inv.orderId)
    if (order && order.status !== 'active') {
      order.status = 'active'
      if (tenant) {
        tenant.status = 'active'
        tenant.planId = order.planId
        tenant.updatedAt = now
      }
      if (order.domain && !ctx.state.sites.some((s) => s.domain === order.domain)) {
        const site: WebsiteSite = {
          id: randomId('site_', 6),
          tenantId: order.tenantId,
          domain: order.domain,
          aliases: [],
          webServer: ctx.state.panelSettings.defaultWebServer,
          phpVersion: ctx.state.panelSettings.defaultPhpVersion,
          runtimeType: 'php',
          docRoot: `${order.tenantId}/${order.domain}/public`,
          sslEnabled: true,
          forceHttps: true,
          sslIssuer: 'letsencrypt',
          sslExpiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
          status: 'active',
          createdAt: now,
          updatedAt: now
        }
        const siteDir = join(ctx.workspaceRoot, 'sites', site.docRoot)
        mkdirSync(siteDir, { recursive: true })
        writeFileSync(
          join(siteDir, 'index.html'),
          `<!doctype html><html><body style="font-family:sans-serif;background:#090e1a;color:#e2e8f0;padding:40px"><h1>${site.domain}</h1><p>Auto-provisioned via PhoeniXServ Cloud Billing.</p></body></html>`,
          'utf8'
        )
        const vhostDir = join(ctx.workspaceRoot, 'vhosts', site.webServer)
        mkdirSync(vhostDir, { recursive: true })
        writeFileSync(join(vhostDir, `${site.domain}.conf`), generateVhostConfig(site, ctx.workspaceRoot), 'utf8')
        ctx.state.sites.unshift(site)
        provisionedSite = site
      }
    }
  }
  return { invoice: inv, provisionedSite }
}

export const billingModule: CloudModule = {
  id: 'billing',
  name: 'PhoeniXServ Billing & Multi-Tenant',
  version: '1.1.0',
  description: 'Hosting plans, multi-tenant clients, automated order provisioning, invoices, and support tickets.',
  async handle(ctx) {
    // KNOWLEDGE BASE & ANNOUNCEMENTS (available in all modes)
    if (ctx.pathname === '/api/kb' && ctx.request.method === 'GET') {
      return json(
        ctx.session?.role === 'admin'
          ? ctx.state.kbArticles
          : ctx.state.kbArticles.filter((k) => k.published)
      )
    }

    if (ctx.pathname === '/api/kb' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ title?: string; category?: string; summary?: string; content?: string }>(
        ctx.request
      )
      if (!body.title?.trim() || !body.content?.trim()) {
        return json({ message: 'title and content required' }, 400)
      }
      const art = {
        id: randomId('kb_', 6),
        title: body.title.trim(),
        category: body.category?.trim() || 'General',
        summary: body.summary?.trim() || body.content.trim().slice(0, 120),
        content: body.content.trim(),
        published: true,
        updatedAt: new Date().toISOString()
      }
      ctx.state.kbArticles.unshift(art)
      ctx.audit('kb.create', art.title)
      await ctx.save()
      return json(art, 201)
    }

    const kbMatch = ctx.pathname.match(/^\/api\/kb\/([^/]+)$/)
    if (kbMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(kbMatch[1])
      ctx.state.kbArticles = ctx.state.kbArticles.filter((k) => k.id !== id)
      await ctx.save()
      return json({ ok: true })
    }

    if (ctx.pathname === '/api/announcements' && ctx.request.method === 'GET') {
      return json(
        ctx.session?.role === 'admin'
          ? ctx.state.announcements
          : ctx.state.announcements.filter((a) => a.published)
      )
    }

    if (ctx.pathname === '/api/announcements' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ title?: string; level?: 'info' | 'warn' | 'maintenance'; body?: string }>(
        ctx.request
      )
      if (!body.title?.trim() || !body.body?.trim()) {
        return json({ message: 'title and body required' }, 400)
      }
      const item = {
        id: randomId('ann_', 6),
        title: body.title.trim(),
        level: body.level || 'info',
        body: body.body.trim(),
        published: true,
        createdAt: new Date().toISOString()
      }
      ctx.state.announcements.unshift(item)
      ctx.audit('announcement.create', item.title)
      await ctx.save()
      return json(item, 201)
    }

    const annMatch = ctx.pathname.match(/^\/api\/announcements\/([^/]+)$/)
    if (annMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(annMatch[1])
      ctx.state.announcements = ctx.state.announcements.filter((a) => a.id !== id)
      await ctx.save()
      return json({ ok: true })
    }

    // All WHMCS Billing, Reseller, and Client Multi-Tenant APIs require Business Mode
    if (
      ctx.pathname.startsWith('/api/billing') ||
      ctx.pathname.startsWith('/api/reseller')
    ) {
      const modeErr = requireBusinessMode(ctx)
      if (modeErr) return modeErr
    }

    // RESELLERS MANAGEMENT & PARTNER PANEL
    if (ctx.pathname === '/api/resellers' && ctx.request.method === 'GET') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      if (ctx.session!.role === 'reseller') {
        return json(ctx.state.resellers.filter((r) => r.id === ctx.session!.resellerId))
      }
      return json(ctx.state.resellers)
    }

    if (ctx.pathname === '/api/resellers' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{
        name?: string
        email?: string
        company?: string
        brandName?: string
        username?: string
        password?: string
        maxClients?: number
        maxSites?: number
        maxDiskMb?: number
        maxBandwidthGb?: number
        commissionPct?: number
        nameservers?: string[]
      }>(ctx.request)
      if (!body.name?.trim() || !body.email?.trim() || !body.username?.trim()) {
        return json({ message: 'name, email, username required' }, 400)
      }
      if (ctx.state.users.some((u) => u.username === body.username!.trim())) {
        return json({ message: 'Username already taken' }, 409)
      }
      const now = new Date().toISOString()
      const resellerId = randomId('res_', 6)
      const userId = randomId('usr_', 6)
      ctx.state.users.push({
        id: userId,
        username: body.username.trim(),
        email: body.email.trim(),
        fullName: body.name.trim(),
        company: body.company?.trim(),
        passwordHash: hashPassword(body.password || 'reseller123'),
        role: 'reseller',
        resellerId,
        active: true,
        createdAt: now
      })
      const profile: ResellerProfile = {
        id: resellerId,
        userId,
        name: body.name.trim(),
        email: body.email.trim(),
        company: body.company?.trim() || body.name.trim(),
        brandName: body.brandName?.trim() || `${body.name.trim()} Cloud`,
        supportEmail: body.email.trim(),
        nameservers:
          Array.isArray(body.nameservers) && body.nameservers.length > 0
            ? body.nameservers
            : ['ns1.phxserv.cloud', 'ns2.phxserv.cloud'],
        maxClients: Number(body.maxClients || 25),
        maxSites: Number(body.maxSites || 100),
        maxDiskMb: Number(body.maxDiskMb || 204800),
        maxBandwidthGb: Number(body.maxBandwidthGb || 5000),
        commissionPct: Number(body.commissionPct ?? ctx.state.panelSettings.resellerDefaultCommissionPct ?? 15),
        walletBalance: 0,
        status: 'active',
        createdAt: now,
        updatedAt: now
      }
      ctx.state.resellers.unshift(profile)
      ctx.audit('reseller.create', `${profile.brandName} (${body.username})`)
      await ctx.save()
      return json(profile, 201)
    }

    const resActionMatch = ctx.pathname.match(/^\/api\/resellers\/([^/]+)\/(suspend|unsuspend)$/)
    if (resActionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(resActionMatch[1])
      const action = resActionMatch[2]
      const resObj = ctx.state.resellers.find((r) => r.id === id)
      if (!resObj) return json({ message: 'Reseller not found' }, 404)
      resObj.status = action === 'suspend' ? 'suspended' : 'active'
      resObj.updatedAt = new Date().toISOString()
      const usr = ctx.state.users.find((u) => u.id === resObj.userId)
      if (usr) usr.active = resObj.status === 'active'
      ctx.audit(`reseller.${action}`, resObj.brandName)
      await ctx.save()
      return json(resObj)
    }

    const resMatch = ctx.pathname.match(/^\/api\/resellers\/([^/]+)$/)
    if (resMatch && ctx.request.method === 'PATCH') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const id = decodeURIComponent(resMatch[1])
      if (ctx.session!.role === 'reseller' && ctx.session!.resellerId !== id) {
        return json({ message: 'Forbidden' }, 403)
      }
      const resObj = ctx.state.resellers.find((r) => r.id === id)
      if (!resObj) return json({ message: 'Reseller not found' }, 404)
      const body = await readBody<Partial<ResellerProfile>>(ctx.request)
      if (body.brandName?.trim()) resObj.brandName = body.brandName.trim()
      if (body.supportEmail?.trim()) resObj.supportEmail = body.supportEmail.trim()
      if (Array.isArray(body.nameservers) && body.nameservers.length > 0) {
        resObj.nameservers = body.nameservers.map((s) => String(s).trim()).filter(Boolean)
      }
      if (ctx.session!.role === 'admin') {
        if (typeof body.maxClients === 'number') resObj.maxClients = body.maxClients
        if (typeof body.maxSites === 'number') resObj.maxSites = body.maxSites
        if (typeof body.maxDiskMb === 'number') resObj.maxDiskMb = body.maxDiskMb
        if (typeof body.maxBandwidthGb === 'number') resObj.maxBandwidthGb = body.maxBandwidthGb
        if (typeof body.commissionPct === 'number') resObj.commissionPct = body.commissionPct
      }
      resObj.updatedAt = new Date().toISOString()
      ctx.audit('reseller.update', resObj.brandName)
      await ctx.save()
      return json(resObj)
    }

    if (ctx.pathname === '/api/reseller/summary' && ctx.request.method === 'GET') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const resellerId =
        ctx.session!.role === 'reseller'
          ? ctx.session!.resellerId
          : ctx.url.searchParams.get('resellerId') || ctx.state.resellers[0]?.id
      const profile = ctx.state.resellers.find((r) => r.id === resellerId) || null
      const subTenants = ctx.state.tenants.filter((t) => t.resellerId === resellerId)
      const subIds = new Set(subTenants.map((t) => t.id))
      const subSites = ctx.state.sites.filter((s) => subIds.has(s.tenantId))
      const subInvoices = ctx.state.invoices.filter((i) => subIds.has(i.tenantId))
      const paidRevenue = subInvoices
        .filter((i) => i.status === 'paid')
        .reduce((acc, i) => acc + i.total, 0)
      const diskUsedMb = subTenants.reduce((acc, t) => acc + (t.diskUsedMb || 0), 0)
      return json({
        profile,
        usage: {
          clients: subTenants.length,
          maxClients: profile?.maxClients || 0,
          sites: subSites.length,
          maxSites: profile?.maxSites || 0,
          diskUsedMb,
          maxDiskMb: profile?.maxDiskMb || 0,
          paidRevenue,
          unpaidInvoices: subInvoices.filter((i) => i.status !== 'paid').length
        }
      })
    }

    // HOSTING PLANS (readable by all signed-in users, editable by admin or reseller for own plans)
    if (ctx.pathname === '/api/billing/plans' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.plans)
    }

    if (ctx.pathname === '/api/billing/plans' && ctx.request.method === 'POST') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const body = await readBody<Partial<HostingPlan>>(ctx.request)
      if (!body.name?.trim()) return json({ message: 'Plan name required' }, 400)
      const plan: HostingPlan = {
        id: randomId('plan_', 6),
        resellerId: ctx.session!.role === 'reseller' ? ctx.session!.resellerId : body.resellerId,
        name: body.name.trim(),
        slug: (body.slug || body.name).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
        priceMonthly: Number(body.priceMonthly ?? 10),
        currency: body.currency || 'USD',
        diskQuotaMb: Number(body.diskQuotaMb ?? 10240),
        bandwidthGb: Number(body.bandwidthGb ?? 1000),
        maxSites: Number(body.maxSites ?? 5),
        maxDatabases: Number(body.maxDatabases ?? 5),
        maxFtp: Number(body.maxFtp ?? 5),
        allowSsl: body.allowSsl !== false,
        allowCron: body.allowCron !== false,
        active: true
      }
      ctx.state.plans.push(plan)
      ctx.audit('plan.create', plan.name)
      await ctx.save()
      return json(plan, 201)
    }

    const planMatch = ctx.pathname.match(/^\/api\/billing\/plans\/([^/]+)$/)
    if (planMatch) {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const id = decodeURIComponent(planMatch[1])
      const idx = ctx.state.plans.findIndex((p) => p.id === id)
      if (idx === -1) return json({ message: 'Plan not found' }, 404)
      if (
        ctx.session!.role === 'reseller' &&
        ctx.state.plans[idx].resellerId !== ctx.session!.resellerId
      ) {
        return json({ message: 'Resellers can only modify their own packages' }, 403)
      }
      if (ctx.request.method === 'PATCH') {
        const body = await readBody<Partial<HostingPlan>>(ctx.request)
        ctx.state.plans[idx] = { ...ctx.state.plans[idx], ...body, id }
        ctx.audit('plan.update', ctx.state.plans[idx].name)
        await ctx.save()
        return json(ctx.state.plans[idx])
      }
      if (ctx.request.method === 'DELETE') {
        const [removed] = ctx.state.plans.splice(idx, 1)
        ctx.audit('plan.delete', removed.name)
        await ctx.save()
        return json({ ok: true })
      }
    }

    // TENANTS / CLIENTS
    if (ctx.pathname === '/api/billing/tenants' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.tenants.filter((t) => canAccessTenant(ctx, t.id)))
    }

    if (ctx.pathname === '/api/billing/tenants' && ctx.request.method === 'POST') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const body = await readBody<{
        name?: string
        email?: string
        company?: string
        username?: string
        password?: string
        planId?: string
        resellerId?: string
      }>(ctx.request)
      if (!body.name?.trim() || !body.email?.trim() || !body.username?.trim()) {
        return json({ message: 'name, email, username required' }, 400)
      }
      const effectiveResellerId =
        ctx.session!.role === 'reseller' ? ctx.session!.resellerId : body.resellerId?.trim() || undefined
      if (ctx.session!.role === 'reseller') {
        const resProfile = ctx.state.resellers.find((r) => r.id === effectiveResellerId)
        if (!resProfile || resProfile.status !== 'active') {
          return json({ message: 'Reseller account is inactive or suspended' }, 403)
        }
        const currentCount = ctx.state.tenants.filter((t) => t.resellerId === effectiveResellerId).length
        if (currentCount >= resProfile.maxClients) {
          return json({ message: `Reseller client pool limit reached (max ${resProfile.maxClients})` }, 403)
        }
      }
      const maxTenants = ctx.state.portal.entitlement.maxTenants
      if (maxTenants > 0 && ctx.state.tenants.length >= maxTenants) {
        return json({ message: `Cloud license limit reached (max ${maxTenants} tenants)` }, 403)
      }
      if (ctx.state.users.some((u) => u.username === body.username?.trim())) {
        return json({ message: 'Username already taken' }, 409)
      }

      const now = new Date().toISOString()
      const tenantId = randomId('ten_', 6)
      const userId = randomId('usr_', 6)
      ctx.state.users.push({
        id: userId,
        username: body.username.trim(),
        email: body.email.trim(),
        fullName: body.name.trim(),
        company: body.company?.trim(),
        passwordHash: hashPassword(body.password || 'client123'),
        role: 'client',
        tenantId,
        resellerId: effectiveResellerId,
        active: true,
        createdAt: now
      })
      const tenant: TenantClient = {
        id: tenantId,
        resellerId: effectiveResellerId,
        name: body.name.trim(),
        email: body.email.trim(),
        company: body.company?.trim(),
        planId: body.planId || ctx.state.plans[0]?.id || 'plan_starter',
        userId,
        status: 'active',
        diskUsedMb: 0,
        bandwidthUsedGb: 0,
        walletBalance: 0,
        createdAt: now,
        updatedAt: now
      }
      ctx.state.tenants.unshift(tenant)
      ctx.audit('tenant.create', `${tenant.name} (${body.username})`)
      await ctx.save()
      return json(tenant, 201)
    }

    const tenantStatusMatch = ctx.pathname.match(/^\/api\/billing\/tenants\/([^/]+)\/(suspend|unsuspend)$/)
    if (tenantStatusMatch && ctx.request.method === 'POST') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      const id = decodeURIComponent(tenantStatusMatch[1])
      const action = tenantStatusMatch[2]
      const tenant = ctx.state.tenants.find((t) => t.id === id)
      if (!tenant) return json({ message: 'Tenant not found' }, 404)
      if (!canAccessTenant(ctx, tenant.id)) return json({ message: 'Forbidden' }, 403)
      tenant.status = action === 'suspend' ? 'suspended' : 'active'
      tenant.updatedAt = new Date().toISOString()
      for (const site of ctx.state.sites) {
        if (site.tenantId === tenant.id) {
          site.status = tenant.status
        }
      }
      ctx.audit(`tenant.${action}`, tenant.name)
      await ctx.save()
      return json(tenant)
    }

    const tenantFundsMatch = ctx.pathname.match(/^\/api\/billing\/tenants\/([^/]+)\/add-funds$/)
    if (tenantFundsMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(tenantFundsMatch[1])
      if (!canAccessTenant(ctx, id)) return json({ message: 'Forbidden' }, 403)
      const tenant = ctx.state.tenants.find((t) => t.id === id)
      if (!tenant) return json({ message: 'Tenant not found' }, 404)
      const body = await readBody<{ amount?: number }>(ctx.request)
      const amt = Math.max(0, Number(body.amount || 0))
      if (amt <= 0) return json({ message: 'Positive amount required' }, 400)
      tenant.walletBalance = Math.round(((tenant.walletBalance || 0) + amt) * 100) / 100
      tenant.updatedAt = new Date().toISOString()
      ctx.audit('billing.add_funds', `${tenant.name}: +$${amt}`)
      await ctx.save()
      return json({ ok: true, tenantId: tenant.id, walletBalance: tenant.walletBalance })
    }

    // ORDERS -> AUTO GENERATE INVOICE
    if (ctx.pathname === '/api/billing/orders' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.orders.filter((o) => canAccessTenant(ctx, o.tenantId)))
    }

    if (ctx.pathname === '/api/billing/orders' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        planId?: string
        domain?: string
        billingCycle?: 'monthly' | 'yearly'
        promoCode?: string
      }>(ctx.request)
      const tenantId =
        ctx.session!.role === 'admin'
          ? body.tenantId?.trim() || ctx.state.tenants[0]?.id
          : ctx.session!.role === 'reseller'
            ? (body.tenantId && canAccessTenant(ctx, body.tenantId)
                ? body.tenantId
                : ctx.state.tenants.find((t) => t.resellerId === ctx.session!.resellerId)?.id)
            : ctx.session!.tenantId
      if (!tenantId) return json({ message: 'Tenant not found' }, 400)
      const plan = ctx.state.plans.find((p) => p.id === body.planId)
      if (!plan) return json({ message: 'Hosting plan not found' }, 404)
      const domain = body.domain?.trim().toLowerCase()
      if (!domain || !domain.includes('.')) return json({ message: 'Valid domain required' }, 400)

      const now = new Date().toISOString()
      const cycle = body.billingCycle === 'yearly' ? 'yearly' : 'monthly'
      let amount = cycle === 'yearly' ? plan.priceMonthly * 10 : plan.priceMonthly
      let appliedPromo = ''
      if (body.promoCode?.trim()) {
        const promo = ctx.state.promoCodes.find(
          (p) => p.code.toUpperCase() === body.promoCode!.trim().toUpperCase() && p.active
        )
        if (promo && promo.usedCount < promo.maxUses) {
          amount = Math.max(0, Math.round(amount * (1 - promo.discountPct / 100) * 100) / 100)
          promo.usedCount += 1
          appliedPromo = `${promo.code} (-${promo.discountPct}%)`
        }
      }
      const orderId = randomId('ord_', 6)
      const invoiceId = randomId('inv_', 6)
      const invNumber = `INV-2026-${String(ctx.state.invoices.length + 1).padStart(4, '0')}`

      const invoice = {
        id: invoiceId,
        number: invNumber,
        tenantId,
        orderId,
        description: `${plan.name} Hosting — ${domain} (${cycle})${appliedPromo ? ` [${appliedPromo}]` : ''}`,
        amount,
        tax: 0,
        total: amount,
        currency: plan.currency,
        status: 'unpaid' as const,
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        createdAt: now
      }
      const order = {
        id: orderId,
        tenantId,
        planId: plan.id,
        domain,
        billingCycle: cycle as 'monthly' | 'yearly',
        amount,
        currency: plan.currency,
        status: 'pending' as const,
        invoiceId,
        createdAt: now
      }
      ctx.state.invoices.unshift(invoice)
      ctx.state.orders.unshift(order)
      ctx.audit('order.create', `${domain} (${invNumber})`)
      await ctx.save()
      return json({ order, invoice }, 201)
    }

    // PROMO CODES
    if (ctx.pathname === '/api/billing/promos' && ctx.request.method === 'GET') {
      const err = requireAdminOrReseller(ctx)
      if (err) return err
      return json(ctx.state.promoCodes)
    }

    if (ctx.pathname === '/api/billing/promos' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ code?: string; discountPct?: number; maxUses?: number }>(ctx.request)
      const code = body.code?.trim().toUpperCase()
      if (!code) return json({ message: 'Promo code required' }, 400)
      const promo = {
        id: randomId('prm_', 6),
        code,
        discountPct: Math.min(100, Math.max(1, Number(body.discountPct || 10))),
        maxUses: Math.max(1, Number(body.maxUses || 100)),
        usedCount: 0,
        active: true,
        createdAt: new Date().toISOString()
      }
      ctx.state.promoCodes.unshift(promo)
      ctx.audit('promo.create', `${promo.code} (${promo.discountPct}%)`)
      await ctx.save()
      return json(promo, 201)
    }

    if (ctx.pathname === '/api/billing/promos/validate' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{ code?: string }>(ctx.request)
      const code = body.code?.trim().toUpperCase() || ''
      const promo = ctx.state.promoCodes.find((p) => p.code.toUpperCase() === code && p.active)
      if (!promo || promo.usedCount >= promo.maxUses) {
        return json({ valid: false, message: 'Promo code invalid or expired' }, 404)
      }
      return json({ valid: true, code: promo.code, discountPct: promo.discountPct })
    }

    const promoMatch = ctx.pathname.match(/^\/api\/billing\/promos\/([^/]+)$/)
    if (promoMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(promoMatch[1])
      ctx.state.promoCodes = ctx.state.promoCodes.filter((p) => p.id !== id)
      await ctx.save()
      return json({ ok: true })
    }

    // INVOICES & AUTO-PROVISIONING PAYMENT
    if (ctx.pathname === '/api/billing/invoices' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.invoices.filter((i) => canAccessTenant(ctx, i.tenantId)))
    }

    if (ctx.pathname === '/api/billing/invoices' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        description?: string
        amount?: number
        tax?: number
        currency?: string
      }>(ctx.request)
      if (!body.tenantId || !body.description?.trim()) {
        return json({ message: 'tenantId and description required' }, 400)
      }
      const amount = Math.max(0, Number(body.amount ?? 10))
      const tax = Math.max(0, Number(body.tax ?? 0))
      const invoice = {
        id: randomId('inv_', 6),
        number: `INV-2026-${String(ctx.state.invoices.length + 1).padStart(4, '0')}`,
        tenantId: body.tenantId,
        description: body.description.trim(),
        amount,
        tax,
        total: amount + tax,
        currency: body.currency || 'USD',
        status: 'unpaid' as const,
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        createdAt: new Date().toISOString()
      }
      ctx.state.invoices.unshift(invoice)
      ctx.audit('invoice.create', invoice.number)
      await ctx.save()
      return json(invoice, 201)
    }

    const receiptMatch = ctx.pathname.match(/^\/api\/billing\/invoices\/([^/]+)\/receipt$/)
    if (receiptMatch && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(receiptMatch[1])
      const inv = ctx.state.invoices.find((i) => i.id === id)
      if (!inv) return json({ message: 'Invoice not found' }, 404)
      if (!canAccessTenant(ctx, inv.tenantId)) return json({ message: 'Forbidden' }, 403)
      const tenant = ctx.state.tenants.find((t) => t.id === inv.tenantId)
      return html(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${inv.number}</title><style>body{font-family:sans-serif;max-width:720px;margin:40px auto;color:#0f172a;padding:24px;border:1px solid #cbd5e1;border-radius:10px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{padding:10px;border-bottom:1px solid #e2e8f0;text-align:left}.badge{padding:3px 10px;border-radius:999px;background:${inv.status === 'paid' ? '#dcfce7;color:#166534' : '#fef3c7;color:#92400e'}}</style></head><body><h1>${ctx.state.panelSettings.panelName}</h1><p><strong>Invoice:</strong> ${inv.number} <span class="badge">${inv.status.toUpperCase()}</span></p><p><strong>Billed To:</strong> ${tenant?.name || inv.tenantId} (${tenant?.email || ''})</p><table><thead><tr><th>Description</th><th>Amount</th><th>Tax</th><th>Total</th></tr></thead><tbody><tr><td>${inv.description}</td><td>${inv.currency} ${inv.amount}</td><td>${inv.currency} ${inv.tax}</td><td><strong>${inv.currency} ${inv.total}</strong></td></tr></tbody></table><p style="margin-top:20px;color:#64748b">Due: ${inv.dueDate.slice(0, 10)}${inv.paidAt ? ' · Paid: ' + inv.paidAt.slice(0, 10) : ''}</p></body></html>`)
    }

    const payMatch = ctx.pathname.match(/^\/api\/billing\/invoices\/([^/]+)\/pay$/)
    if (payMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(payMatch[1])
      const existing = ctx.state.invoices.find((i) => i.id === id)
      if (!existing) return json({ message: 'Invoice not found' }, 404)
      if (!canAccessTenant(ctx, existing.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ paymentMethod?: string }>(ctx.request)
      const method = body.paymentMethod || 'Portal Instant Pay'
      if (method === 'Wallet Credit' && existing.status !== 'paid') {
        const tenant = ctx.state.tenants.find((t) => t.id === existing.tenantId)
        const bal = tenant?.walletBalance || 0
        if (!tenant || bal < existing.total) {
          return json({ message: `Insufficient wallet balance ($${bal} < $${existing.total})` }, 400)
        }
        tenant.walletBalance = Math.round((bal - existing.total) * 100) / 100
      }
      const updated = provisionForInvoice(ctx, id, method)
      ctx.audit('invoice.paid_and_provisioned', existing.number)
      await ctx.save()
      return json(updated)
    }

    const proofMatch = ctx.pathname.match(/^\/api\/billing\/invoices\/([^/]+)\/submit-proof$/)
    if (proofMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(proofMatch[1])
      const existing = ctx.state.invoices.find((i) => i.id === id)
      if (!existing) return json({ message: 'Invoice not found' }, 404)
      if (!canAccessTenant(ctx, existing.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ method?: string; reference?: string; senderName?: string; note?: string }>(
        ctx.request
      )
      if (!body.reference?.trim() || !body.senderName?.trim()) {
        return json({ message: 'Transfer reference and sender name required' }, 400)
      }
      const ticket = {
        id: randomId('tkt_', 6),
        tenantId: existing.tenantId,
        subject: `Payment Confirmation: ${existing.number}`,
        department: 'Billing' as const,
        priority: 'high' as const,
        status: 'open' as const,
        messages: [
          {
            sender: ctx.session!.username,
            role: ctx.session!.role,
            body: `Method: ${body.method || 'Bank Transfer / QRIS'} | Ref: ${body.reference.trim()} | Sender: ${body.senderName.trim()}${body.note ? ` | Note: ${body.note.trim()}` : ''}`,
            createdAt: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      ctx.state.tickets.unshift(ticket)
      ctx.audit('invoice.proof_submitted', `${existing.number}:${body.reference.trim()}`)
      await ctx.save()
      return json({ ok: true, invoiceNumber: existing.number, ticketId: ticket.id }, 201)
    }

    const webhookMatch = ctx.pathname.match(/^\/api\/billing\/webhooks\/([^/]+)$/)
    if (webhookMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const provider = decodeURIComponent(webhookMatch[1])
      const body = await readBody<{ invoiceId?: string; invoiceNumber?: string; status?: string }>(
        ctx.request
      )
      const target = ctx.state.invoices.find(
        (i) =>
          (body.invoiceId && i.id === body.invoiceId) ||
          (body.invoiceNumber && i.number === body.invoiceNumber)
      )
      if (!target) return json({ message: 'Invoice not found for webhook' }, 404)
      if ((body.status || 'paid').toLowerCase() === 'paid') {
        const res = provisionForInvoice(ctx, target.id, `Webhook (${provider})`)
        ctx.audit('billing.webhook_paid', `${provider}:${target.number}`)
        await ctx.save()
        return json({ ok: true, provider, ...res })
      }
      return json({ ok: true, provider, ignored: true })
    }

    if (ctx.pathname === '/api/billing/recalc-usage' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const updatedTenants: Array<{ id: string; diskUsedMb: number }> = []
      for (const t of ctx.state.tenants) {
        if (!canAccessTenant(ctx, t.id)) continue
        t.diskUsedMb = computeDirectorySizeMb(join(ctx.workspaceRoot, 'sites', t.id))
        t.updatedAt = new Date().toISOString()
        updatedTenants.push({ id: t.id, diskUsedMb: t.diskUsedMb })
      }
      ctx.audit('billing.recalc_usage', `${updatedTenants.length} tenants`)
      await ctx.save()
      return json({ ok: true, updatedTenants })
    }

    if (ctx.pathname === '/api/billing/run-lifecycle' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const nowMs = Date.now()
      let suspended = 0
      for (const inv of ctx.state.invoices) {
        if (inv.status === 'unpaid' && new Date(inv.dueDate).getTime() < nowMs) {
          inv.status = 'overdue'
          const tenant = ctx.state.tenants.find((t) => t.id === inv.tenantId)
          if (tenant && tenant.status === 'active') {
            tenant.status = 'suspended'
            suspended++
            for (const s of ctx.state.sites) {
              if (s.tenantId === tenant.id) s.status = 'suspended'
            }
          }
        }
      }
      ctx.audit('billing.lifecycle_run', `${suspended} suspended`)
      await ctx.save()
      return json({ ok: true, suspended })
    }

    // SUPPORT TICKETS
    if (ctx.pathname === '/api/billing/tickets' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.tickets.filter((t) => canAccessTenant(ctx, t.tenantId)))
    }

    if (ctx.pathname === '/api/billing/tickets' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        subject?: string
        department?: 'Technical' | 'Billing' | 'Sales'
        priority?: 'low' | 'medium' | 'high'
        message?: string
      }>(ctx.request)
      if (!body.subject?.trim() || !body.message?.trim()) {
        return json({ message: 'Subject and message required' }, 400)
      }
      const tenantId =
        ctx.session!.role === 'admin'
          ? body.tenantId?.trim() || ctx.state.tenants[0]?.id || 'ten_demo'
          : ctx.session!.role === 'reseller'
            ? (body.tenantId && canAccessTenant(ctx, body.tenantId)
                ? body.tenantId
                : ctx.state.tenants.find((t) => t.resellerId === ctx.session!.resellerId)?.id || '')
            : ctx.session!.tenantId || 'ten_demo'
      if (!tenantId) return json({ message: 'Tenant not found' }, 400)
      const now = new Date().toISOString()
      const ticket = {
        id: randomId('tkt_', 6),
        tenantId,
        subject: body.subject.trim(),
        department: body.department || 'Technical',
        priority: body.priority || 'medium',
        status: 'open' as const,
        messages: [
          {
            sender: ctx.session!.username,
            role: ctx.session!.role,
            body: body.message.trim(),
            createdAt: now
          }
        ],
        createdAt: now,
        updatedAt: now
      }
      ctx.state.tickets.unshift(ticket)
      ctx.audit('ticket.create', ticket.subject)
      await ctx.save()
      return json(ticket, 201)
    }

    const replyMatch = ctx.pathname.match(/^\/api\/billing\/tickets\/([^/]+)\/reply$/)
    if (replyMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(replyMatch[1])
      const ticket = ctx.state.tickets.find((t) => t.id === id)
      if (!ticket) return json({ message: 'Ticket not found' }, 404)
      if (!canAccessTenant(ctx, ticket.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ message?: string; status?: 'open' | 'answered' | 'closed' }>(
        ctx.request
      )
      const now = new Date().toISOString()
      if (body.message?.trim()) {
        ticket.messages.push({
          sender: ctx.session!.username,
          role: ctx.session!.role,
          body: body.message.trim(),
          createdAt: now
        })
      }
      ticket.status =
        body.status || (ctx.session!.role === 'admin' || ctx.session!.role === 'reseller' ? 'answered' : 'open')
      ticket.updatedAt = now
      await ctx.save()
      return json(ticket)
    }

    return null
  }
}
