import { chmodSync, copyFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { hashPassword, randomId } from '../core/auth'
import {
  computeDirectorySizeMb,
  executeWorkspaceCommand,
  generateSslCertificateArtifacts
} from '../core/executor'
import {
  canAccessTenant,
  json,
  readBody,
  requireAdmin,
  requireAuth,
  resolveSafeSubpath,
  resolveTenantScope
} from '../core/http'
import type { CloudModule, WebsiteSite } from '../types'

export function generateVhostConfig(site: WebsiteSite, workspaceRoot: string): string {
  const fullDocRoot = join(workspaceRoot, 'sites', site.docRoot)
  if (site.webServer === 'caddy') {
    const hosts = [site.domain, ...site.aliases].join(', ')
    const upstream = site.proxyTarget
      ? `  reverse_proxy ${site.proxyTarget}`
      : site.runtimeType === 'php'
        ? `  php_fastcgi 127.0.0.1:90${site.phpVersion.replace('.', '')}\n  file_server`
        : `  file_server`
    return `${hosts} {\n  root * ${fullDocRoot}\n${upstream}\n  encode gzip zstd\n}\n`
  }

  if (site.webServer === 'apache') {
    const aliases = site.aliases.length ? `  ServerAlias ${site.aliases.join(' ')}\n` : ''
    return `<VirtualHost *:80>\n  ServerName ${site.domain}\n${aliases}  DocumentRoot "${fullDocRoot}"\n  <Directory "${fullDocRoot}">\n    AllowOverride All\n    Require all granted\n  </Directory>\n</VirtualHost>\n`
  }

  const serverNames = [site.domain, ...site.aliases].join(' ')
  const sslBlock = site.sslEnabled
    ? `  listen 443 ssl http2;\n  ssl_certificate /etc/phoenixserv/ssl/${site.domain}/fullchain.pem;\n  ssl_certificate_key /etc/phoenixserv/ssl/${site.domain}/privkey.pem;\n`
    : ''
  const locationBlock = site.proxyTarget
    ? `  location / {\n    proxy_pass ${site.proxyTarget};\n    proxy_set_header Host $host;\n    proxy_set_header X-Real-IP $remote_addr;\n  }`
    : site.runtimeType === 'php'
      ? `  location / {\n    try_files $uri $uri/ /index.php?$query_string;\n  }\n  location ~ \\.php$ {\n    fastcgi_pass 127.0.0.1:90${site.phpVersion.replace('.', '')};\n    include fastcgi_params;\n    fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;\n  }`
      : `  location / {\n    try_files $uri $uri/ =404;\n  }`

  return `server {\n  listen 80;\n${sslBlock}  server_name ${serverNames};\n  root ${fullDocRoot};\n  index index.php index.html;\n${locationBlock}\n}\n`
}

function writeSiteArtifacts(site: WebsiteSite, workspaceRoot: string): void {
  const siteRoot = resolveSafeSubpath(join(workspaceRoot, 'sites'), site.docRoot)
  mkdirSync(siteRoot, { recursive: true })
  const indexHtml = join(siteRoot, 'index.html')
  const indexPhp = join(siteRoot, 'index.php')
  if (!existsSafe(indexHtml) && !existsSafe(indexPhp)) {
    writeFileSync(
      indexHtml,
      `<!doctype html><html><body style="font-family:sans-serif;background:#0a0f1c;color:#fff;padding:48px"><h1>${site.domain}</h1><p>Hosted by PhoeniXServ Cloud.</p></body></html>`,
      'utf8'
    )
  }
  const vhostDir = join(workspaceRoot, 'vhosts', site.webServer)
  mkdirSync(vhostDir, { recursive: true })
  writeFileSync(join(vhostDir, `${site.domain}.conf`), generateVhostConfig(site, workspaceRoot), 'utf8')
}

function existsSafe(p: string): boolean {
  try {
    statSync(p)
    return true
  } catch {
    return false
  }
}

export const hostingModule: CloudModule = {
  id: 'hosting',
  name: 'PhoeniXServ Web & Hosting Suite',
  version: '1.1.0',
  description: 'Websites, virtual hosts, SSL certificates, databases, FTP, file manager, cron jobs, and firewall.',
  async handle(ctx) {
    // WEBSITES
    if (ctx.pathname === '/api/hosting/sites' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      const items = ctx.state.sites
        .filter((s) => canAccessTenant(ctx, s.tenantId))
        .map((s) => ({ ...s, vhostPreview: generateVhostConfig(s, ctx.workspaceRoot) }))
      return json(items)
    }

    if (ctx.pathname === '/api/hosting/sites' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<Partial<WebsiteSite>>(ctx.request)
      const domain = body.domain?.trim().toLowerCase()
      if (!domain || !domain.includes('.')) return json({ message: 'Valid domain required' }, 400)
      if (ctx.state.sites.some((s) => s.domain === domain)) {
        return json({ message: 'Domain already exists' }, 409)
      }

      const tenantId = resolveTenantScope(ctx, body.tenantId)
      const tenant = ctx.state.tenants.find((t) => t.id === tenantId)
      const plan =
        ctx.state.panelSettings.panelMode === 'business'
          ? ctx.state.plans.find((p) => p.id === tenant?.planId)
          : undefined
      const tenantSiteCount = ctx.state.sites.filter((s) => s.tenantId === tenantId).length
      if (plan && tenantSiteCount >= plan.maxSites) {
        return json({ message: `Plan limit reached (max ${plan.maxSites} sites)` }, 403)
      }
      const maxDomains = ctx.state.portal.entitlement.maxDomains
      if (maxDomains > 0 && ctx.state.sites.length >= maxDomains) {
        return json({ message: `Cloud license limit reached (max ${maxDomains} domains)` }, 403)
      }

      const now = new Date().toISOString()
      const site: WebsiteSite = {
        id: randomId('site_', 6),
        tenantId,
        domain,
        aliases: Array.isArray(body.aliases) ? body.aliases : [],
        webServer: body.webServer || ctx.state.panelSettings.defaultWebServer,
        phpVersion: body.phpVersion || ctx.state.panelSettings.defaultPhpVersion,
        runtimeType: body.runtimeType || 'php',
        proxyTarget: body.proxyTarget?.trim() || undefined,
        docRoot: body.docRoot?.trim() || `${tenantId}/${domain}/public`,
        sslEnabled: Boolean(body.sslEnabled),
        forceHttps: Boolean(body.forceHttps),
        sslIssuer: body.sslEnabled ? 'letsencrypt' : undefined,
        sslExpiresAt: body.sslEnabled ? new Date(Date.now() + 90 * 86400000).toISOString() : undefined,
        status: 'active',
        createdAt: now,
        updatedAt: now
      }
      writeSiteArtifacts(site, ctx.workspaceRoot)
      ctx.state.sites.unshift(site)
      ctx.audit('site.create', site.domain)
      await ctx.save()
      return json({ ...site, vhostPreview: generateVhostConfig(site, ctx.workspaceRoot) }, 201)
    }

    const siteSslMatch = ctx.pathname.match(/^\/api\/hosting\/sites\/([^/]+)\/ssl$/)
    if (siteSslMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(siteSslMatch[1])
      const site = ctx.state.sites.find((s) => s.id === id)
      if (!site) return json({ message: 'Site not found' }, 404)
      if (!canAccessTenant(ctx, site.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ issuer?: 'letsencrypt' | 'phoenixserv-ca'; forceHttps?: boolean }>(
        ctx.request
      )
      const issuer = body.issuer || 'letsencrypt'
      const certInfo = generateSslCertificateArtifacts(ctx.workspaceRoot, site.domain, issuer)
      site.sslEnabled = true
      site.sslIssuer = issuer
      site.forceHttps = body.forceHttps !== false
      site.sslExpiresAt = new Date(Date.now() + 90 * 86400000).toISOString()
      site.updatedAt = new Date().toISOString()
      writeSiteArtifacts(site, ctx.workspaceRoot)
      ctx.audit('site.ssl_issue', `${site.domain} (${certInfo.method})`)
      await ctx.save()
      return json({ ...site, certificate: certInfo })
    }

    const siteVhostMatch = ctx.pathname.match(/^\/api\/hosting\/sites\/([^/]+)\/vhost$/)
    if (siteVhostMatch) {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(siteVhostMatch[1])
      const site = ctx.state.sites.find((s) => s.id === id)
      if (!site) return json({ message: 'Site not found' }, 404)
      if (!canAccessTenant(ctx, site.tenantId)) return json({ message: 'Forbidden' }, 403)
      const vhostPath = join(ctx.workspaceRoot, 'vhosts', site.webServer, `${site.domain}.conf`)
      if (ctx.request.method === 'GET') {
        const content = existsSafe(vhostPath)
          ? readFileSync(vhostPath, 'utf8')
          : generateVhostConfig(site, ctx.workspaceRoot)
        return json({ id: site.id, domain: site.domain, webServer: site.webServer, vhostPath, content })
      }
      if (ctx.request.method === 'PUT') {
        const body = await readBody<{ content?: string }>(ctx.request)
        if (typeof body.content !== 'string' || !body.content.trim()) {
          return json({ message: 'vhost content required' }, 400)
        }
        mkdirSync(join(ctx.workspaceRoot, 'vhosts', site.webServer), { recursive: true })
        writeFileSync(vhostPath, body.content, 'utf8')
        ctx.audit('site.vhost_edit', site.domain)
        await ctx.save()
        return json({ ok: true, vhostPath })
      }
    }

    const siteDeployMatch = ctx.pathname.match(/^\/api\/hosting\/sites\/([^/]+)\/deploy-app$/)
    if (siteDeployMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(siteDeployMatch[1])
      const site = ctx.state.sites.find((s) => s.id === id)
      if (!site) return json({ message: 'Site not found' }, 404)
      if (!canAccessTenant(ctx, site.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{
        template?: 'wordpress' | 'laravel' | 'node-api' | 'python-wsgi' | 'static-landing'
      }>(ctx.request)
      const template = body.template || 'static-landing'
      const siteRoot = resolveSafeSubpath(join(ctx.workspaceRoot, 'sites'), site.docRoot)
      mkdirSync(siteRoot, { recursive: true })
      const deployedFiles: string[] = []
      if (template === 'wordpress') {
        writeFileSync(
          join(siteRoot, 'index.php'),
          `<?php\n// PhoeniXServ WordPress Bootstrap for ${site.domain}\nheader('Content-Type: text/html; charset=utf-8');\necho "<h1>WordPress Starter - ${site.domain}</h1><p>PHP " . PHP_VERSION . "</p>";\n`,
          'utf8'
        )
        writeFileSync(
          join(siteRoot, 'wp-config-sample.php'),
          `<?php\ndefine('DB_NAME', '${site.domain.replace(/[^a-z0-9]/gi, '_')}_wp');\ndefine('DB_HOST', '127.0.0.1');\n`,
          'utf8'
        )
        site.runtimeType = 'php'
        deployedFiles.push('index.php', 'wp-config-sample.php')
      } else if (template === 'laravel') {
        writeFileSync(
          join(siteRoot, 'index.php'),
          `<?php\n// Laravel-compatible Public Entry (${site.domain})\necho json_encode(['framework' => 'laravel-starter', 'domain' => '${site.domain}', 'status' => 'ok']);\n`,
          'utf8'
        )
        writeFileSync(
          join(siteRoot, '.env.example'),
          `APP_NAME="${site.domain}"\nAPP_URL=https://${site.domain}\nDB_CONNECTION=mysql\n`,
          'utf8'
        )
        site.runtimeType = 'php'
        deployedFiles.push('index.php', '.env.example')
      } else if (template === 'node-api') {
        writeFileSync(
          join(siteRoot, 'server.mjs'),
          `import http from 'node:http';\nhttp.createServer((_, res) => {\n  res.writeHead(200, { 'content-type': 'application/json' });\n  res.end(JSON.stringify({ app: '${site.domain}', runtime: 'node', ok: true }));\n}).listen(process.env.PORT || 3000);\n`,
          'utf8'
        )
        site.runtimeType = 'node'
        deployedFiles.push('server.mjs')
      } else if (template === 'python-wsgi') {
        writeFileSync(
          join(siteRoot, 'app.py'),
          `def application(environ, start_response):\n    start_response('200 OK', [('Content-Type', 'text/plain')])\n    return [b'PhoeniXServ Python App - ${site.domain}']\n`,
          'utf8'
        )
        site.runtimeType = 'python'
        deployedFiles.push('app.py')
      } else {
        writeFileSync(
          join(siteRoot, 'index.html'),
          `<!doctype html><html><body style="font-family:sans-serif;background:#0f172a;color:#e2e8f0;padding:48px"><h1>${site.domain}</h1><p>Deployed with PhoeniXServ One-Click Installer.</p></body></html>`,
          'utf8'
        )
        site.runtimeType = 'static'
        deployedFiles.push('index.html')
      }
      site.updatedAt = new Date().toISOString()
      writeSiteArtifacts(site, ctx.workspaceRoot)
      ctx.audit('site.deploy_app', `${site.domain}:${template}`)
      await ctx.save()
      return json({ ok: true, template, deployedFiles, site })
    }

    const siteMatch = ctx.pathname.match(/^\/api\/hosting\/sites\/([^/]+)$/)
    if (siteMatch) {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(siteMatch[1])
      const idx = ctx.state.sites.findIndex((s) => s.id === id)
      if (idx === -1) return json({ message: 'Site not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.sites[idx].tenantId)) return json({ message: 'Forbidden' }, 403)

      if (ctx.request.method === 'PATCH') {
        const body = await readBody<Partial<WebsiteSite>>(ctx.request)
        ctx.state.sites[idx] = {
          ...ctx.state.sites[idx],
          ...(body.webServer ? { webServer: body.webServer } : {}),
          ...(body.phpVersion ? { phpVersion: body.phpVersion } : {}),
          ...(body.runtimeType ? { runtimeType: body.runtimeType } : {}),
          ...(body.proxyTarget !== undefined ? { proxyTarget: body.proxyTarget } : {}),
          ...(typeof body.forceHttps === 'boolean' ? { forceHttps: body.forceHttps } : {}),
          ...(body.status ? { status: body.status } : {}),
          updatedAt: new Date().toISOString()
        }
        writeSiteArtifacts(ctx.state.sites[idx], ctx.workspaceRoot)
        ctx.audit('site.update', ctx.state.sites[idx].domain)
        await ctx.save()
        return json(ctx.state.sites[idx])
      }
      if (ctx.request.method === 'DELETE') {
        const [removed] = ctx.state.sites.splice(idx, 1)
        ctx.audit('site.delete', removed.domain)
        await ctx.save()
        return json({ ok: true })
      }
    }

    // DATABASES
    if (ctx.pathname === '/api/hosting/databases' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.databases.filter((d) => canAccessTenant(ctx, d.tenantId)))
    }

    if (ctx.pathname === '/api/hosting/databases' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        engine?: 'mysql' | 'mariadb' | 'postgresql' | 'redis' | 'mongodb'
        name?: string
        username?: string
      }>(ctx.request)
      if (!body.name?.trim()) return json({ message: 'Database name required' }, 400)
      const tenantId = resolveTenantScope(ctx, body.tenantId)
      const tenant = ctx.state.tenants.find((t) => t.id === tenantId)
      const plan =
        ctx.state.panelSettings.panelMode === 'business'
          ? ctx.state.plans.find((p) => p.id === tenant?.planId)
          : undefined
      if (plan && ctx.state.databases.filter((d) => d.tenantId === tenantId).length >= plan.maxDatabases) {
        return json({ message: `Plan limit reached (max ${plan.maxDatabases} databases)` }, 403)
      }
      const engine = body.engine || 'mysql'
      const portMap = { mysql: 3306, mariadb: 3306, postgresql: 5432, redis: 6379, mongodb: 27017 }
      const item = {
        id: randomId('db_', 6),
        tenantId,
        engine,
        name: body.name.trim().replace(/[^a-zA-Z0-9_]/g, '_'),
        username: (body.username?.trim() || `${body.name.trim()}_usr`).replace(/[^a-zA-Z0-9_]/g, '_'),
        passwordMasked: '••••••••••••',
        host: '127.0.0.1',
        port: portMap[engine],
        sizeMb: 1,
        status: 'active' as const,
        createdAt: new Date().toISOString()
      }
      ctx.state.databases.unshift(item)
      ctx.audit('db.create', `${engine}:${item.name}`)
      await ctx.save()
      return json({ ...item, generatedPassword: randomId('dbp_', 8) }, 201)
    }

    const dbMatch = ctx.pathname.match(/^\/api\/hosting\/databases\/([^/]+)$/)
    if (dbMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbMatch[1])
      const idx = ctx.state.databases.findIndex((d) => d.id === id)
      if (idx === -1) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.databases[idx].tenantId)) return json({ message: 'Forbidden' }, 403)
      const [removed] = ctx.state.databases.splice(idx, 1)
      ctx.audit('db.delete', removed.name)
      await ctx.save()
      return json({ ok: true })
    }

    // Change DB username / rotate password
    if (dbMatch && ctx.request.method === 'PATCH') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbMatch[1])
      const item = ctx.state.databases.find((d) => d.id === id)
      if (!item) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, item.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ username?: string; rotatePassword?: boolean }>(ctx.request)
      if (body.username?.trim()) item.username = body.username.trim().replace(/[^a-zA-Z0-9_]/g, '_')
      let generatedPassword: string | undefined
      if (body.rotatePassword) {
        generatedPassword = randomId('dbp_', 10)
        item.passwordMasked = '••••••••••••'
      }
      item.status = 'active'
      ctx.audit('db.update', item.name)
      await ctx.save()
      return json({ ...item, generatedPassword })
    }

    const runDb = (command: string, timeoutMs = 20000) =>
      executeWorkspaceCommand(ctx.state.panelSettings.execMode, ctx.workspaceRoot, command, timeoutMs, '')

    // Import SQL (base64) into the database
    const dbImportMatch = ctx.pathname.match(/^\/api\/hosting\/databases\/([^/]+)\/import$/)
    if (dbImportMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbImportMatch[1])
      const item = ctx.state.databases.find((d) => d.id === id)
      if (!item) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, item.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ sqlBase64?: string }>(ctx.request)
      if (!body.sqlBase64) return json({ message: 'sqlBase64 required' }, 400)
      const sql = Buffer.from(body.sqlBase64, 'base64').toString('utf8')
      const tmpRel = `.import-${item.id}.sql`
      writeFileSync(join(ctx.workspaceRoot, tmpRel), sql, 'utf8')
      const bin = item.engine === 'postgresql' ? 'psql' : 'mysql'
      const res = await runDb(`${bin} -h ${item.host} -P ${item.port} -u ${item.username} ${item.name} < ${tmpRel}`)
      rmSync(join(ctx.workspaceRoot, tmpRel), { force: true })
      ctx.audit('db.import', item.name)
      await ctx.save()
      return json({ ok: res.ok, mode: res.mode, stderr: res.stderr })
    }

    // Export database (mysqldump / pg_dump) as base64
    const dbExportMatch = ctx.pathname.match(/^\/api\/hosting\/databases\/([^/]+)\/export$/)
    if (dbExportMatch && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbExportMatch[1])
      const item = ctx.state.databases.find((d) => d.id === id)
      if (!item) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, item.tenantId)) return json({ message: 'Forbidden' }, 403)
      const bin = item.engine === 'postgresql' ? 'pg_dump' : 'mysqldump'
      const tmpRel = `.export-${item.id}.sql`
      const res = await runDb(`${bin} -h ${item.host} -P ${item.port} -u ${item.username} ${item.name} > ${tmpRel}`, 30000)
      if (!res.ok) {
        rmSync(join(ctx.workspaceRoot, tmpRel), { force: true })
        return json({ message: res.stderr || 'Export failed' }, 400)
      }
      const out = readFileSync(join(ctx.workspaceRoot, tmpRel)).toString('base64')
      rmSync(join(ctx.workspaceRoot, tmpRel), { force: true })
      ctx.audit('db.export', item.name)
      await ctx.save()
      return json({ ok: true, filename: `${item.name}.sql`, sqlBase64: out, mode: res.mode })
    }

    // Execute SQL query against a database
    const dbQueryMatch = ctx.pathname.match(/^\/api\/hosting\/databases\/([^/]+)\/query$/)
    if (dbQueryMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbQueryMatch[1])
      const item = ctx.state.databases.find((d) => d.id === id)
      if (!item) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, item.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ sql?: string }>(ctx.request)
      if (!body.sql?.trim()) return json({ message: 'sql required' }, 400)
      const tmpRel = `.query-${item.id}.sql`
      const outRel = `.query-${item.id}.out`
      writeFileSync(join(ctx.workspaceRoot, tmpRel), body.sql, 'utf8')
      const cmd =
        item.engine === 'postgresql'
          ? `psql -h ${item.host} -p ${item.port} -U ${item.username} -d ${item.name} -f ${tmpRel}`
          : `mysql -h ${item.host} -P ${item.port} -u ${item.username} ${item.name} < ${tmpRel}`
      const res = await runDb(`${cmd} > ${outRel} 2>&1`, 30000)
      let output = ''
      try {
        output = readFileSync(join(ctx.workspaceRoot, outRel), 'utf8')
      } catch {
        // ignore missing output
      }
      rmSync(join(ctx.workspaceRoot, tmpRel), { force: true })
      rmSync(join(ctx.workspaceRoot, outRel), { force: true })
      ctx.audit('db.query', item.name)
      await ctx.save()
      return json({ ok: res.ok, mode: res.mode, output, stderr: res.stderr })
    }

    // phpMyAdmin / pgAdmin link
    const dbPmaMatch = ctx.pathname.match(/^\/api\/hosting\/databases\/([^/]+)\/phpmyadmin$/)
    if (dbPmaMatch && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(dbPmaMatch[1])
      const item = ctx.state.databases.find((d) => d.id === id)
      if (!item) return json({ message: 'Database not found' }, 404)
      if (!canAccessTenant(ctx, item.tenantId)) return json({ message: 'Forbidden' }, 403)
      ctx.audit('db.phpmyadmin', item.name)
      await ctx.save()
      const url =
        item.engine === 'postgresql'
          ? `http://${item.host}:${item.port}/pgadmin`
          : `http://${item.host}:${item.port}/phpmyadmin`
      return json({ ok: true, url, engine: item.engine })
    }

    // FTP ACCOUNTS
    if (ctx.pathname === '/api/hosting/ftp' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(
        ctx.state.ftpAccounts
          .filter((f) => canAccessTenant(ctx, f.tenantId))
          .map(({ passwordHash: _p, ...rest }) => rest)
      )
    }

    if (ctx.pathname === '/api/hosting/ftp' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{
        tenantId?: string
        username?: string
        password?: string
        homeDir?: string
        quotaMb?: number
      }>(ctx.request)
      if (!body.username?.trim() || !body.password) {
        return json({ message: 'Username and password required' }, 400)
      }
      const tenantId = resolveTenantScope(ctx, body.tenantId)
      const item = {
        id: randomId('ftp_', 6),
        tenantId,
        username: body.username.trim(),
        passwordHash: hashPassword(body.password),
        homeDir: body.homeDir?.trim() || tenantId,
        quotaMb: Number(body.quotaMb || 2048),
        status: 'active' as const,
        createdAt: new Date().toISOString()
      }
      ctx.state.ftpAccounts.unshift(item)
      ctx.audit('ftp.create', item.username)
      await ctx.save()
      const { passwordHash: _p, ...safe } = item
      return json(safe, 201)
    }

    const ftpMatch = ctx.pathname.match(/^\/api\/hosting\/ftp\/([^/]+)$/)
    if (ftpMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(ftpMatch[1])
      const idx = ctx.state.ftpAccounts.findIndex((f) => f.id === id)
      if (idx === -1) return json({ message: 'FTP account not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.ftpAccounts[idx].tenantId)) return json({ message: 'Forbidden' }, 403)
      const [removedFtp] = ctx.state.ftpAccounts.splice(idx, 1)
      ctx.audit('ftp.delete', removedFtp?.username || id)
      await ctx.save()
      return json({ ok: true })
    }

    // FILE MANAGER (STRICTLY CONFINED TO TENANT SANDBOX ROOT)
    if (ctx.pathname.startsWith('/api/hosting/files')) {
      const err = requireAuth(ctx)
      if (err) return err
      let scopeRoot = join(ctx.workspaceRoot, 'sites', ctx.session!.tenantId || 'ten_demo')
      if (ctx.session!.role === 'admin') {
        scopeRoot = join(ctx.workspaceRoot, 'sites')
      } else if (ctx.session!.role === 'reseller') {
        const reqTenant = ctx.url.searchParams.get('tenantId')?.trim()
        const resolvedTenant = resolveTenantScope(ctx, reqTenant)
        if (!resolvedTenant || !canAccessTenant(ctx, resolvedTenant)) {
          return json({ message: 'No accessible tenant directory for reseller' }, 403)
        }
        scopeRoot = join(ctx.workspaceRoot, 'sites', resolvedTenant)
      }

      const scopeCwdRel = relative(ctx.workspaceRoot, scopeRoot) || '.'
      const runInScope = (command: string, timeoutMs = 20000) =>
        executeWorkspaceCommand(
          ctx.state.panelSettings.execMode,
          ctx.workspaceRoot,
          command,
          timeoutMs,
          scopeCwdRel
        )

      if (ctx.pathname === '/api/hosting/files/download' && ctx.request.method === 'GET') {
        const rel = ctx.url.searchParams.get('path') || ''
        if (!rel.trim()) return json({ message: 'File path required' }, 400)
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          const st = statSync(target)
          if (!st.isFile()) return json({ message: 'Path is not a file' }, 400)
          const name = rel.split('/').pop() || 'file.txt'
          ctx.audit('files.download', rel)
          await ctx.save()
          return new Response(readFileSync(target), {
            status: 200,
            headers: {
              'content-type': 'application/octet-stream',
              'content-disposition': `attachment; filename="${name.replaceAll('"', '')}"`
            }
          })
        } catch (e: any) {
          return json({ message: e?.message || 'Download failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files' && ctx.request.method === 'GET') {
        const rel = ctx.url.searchParams.get('path') || ''
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          const st = statSync(target)
          if (st.isFile()) {
            const mode = (st.mode & 0o777).toString(8).padStart(3, '0')
            if (st.size > 1024 * 1024) {
              return json({ kind: 'file', path: rel, size: st.size, mode, binary: false, editable: false })
            }
            const buf = readFileSync(target)
            const sample = buf.subarray(0, Math.min(buf.length, 8000))
            const isBinary = sample.includes(0)
            if (isBinary) {
              return json({ kind: 'file', path: rel, size: st.size, mode, binary: true, editable: false })
            }
            return json({ kind: 'file', path: rel, content: buf.toString('utf8'), size: st.size, mode, binary: false, editable: true })
          }
          const entries = readdirSync(target, { withFileTypes: true }).map((ent) => {
            const full = join(target, ent.name)
            const s = statSync(full)
            return {
              name: ent.name,
              kind: ent.isDirectory() ? 'dir' : 'file',
              size: s.size,
              updatedAt: s.mtime.toISOString(),
              mode: (s.mode & 0o777).toString(8).padStart(3, '0')
            }
          })
          return json({ kind: 'dir', path: rel, entries })
        } catch (e: any) {
          return json({ message: e?.message || 'File error' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/write' && ctx.request.method === 'POST') {
        const body = await readBody<{ path?: string; content?: string; mkdir?: boolean }>(ctx.request)
        if (!body.path?.trim()) return json({ message: 'Path required' }, 400)
        try {
          const target = resolveSafeSubpath(scopeRoot, body.path)
          if (body.mkdir) {
            mkdirSync(target, { recursive: true })
          } else {
            mkdirSync(resolveSafeSubpath(scopeRoot, body.path.split('/').slice(0, -1).join('/')), {
              recursive: true
            })
            writeFileSync(target, body.content ?? '', 'utf8')
          }
          ctx.audit('files.write', body.path)
          await ctx.save()
          return json({ ok: true, path: body.path })
        } catch (e: any) {
          return json({ message: e?.message || 'Write failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/rename' && ctx.request.method === 'POST') {
        const body = await readBody<{ from?: string; to?: string }>(ctx.request)
        if (!body.from?.trim() || !body.to?.trim()) {
          return json({ message: 'from and to paths required' }, 400)
        }
        try {
          const srcPath = resolveSafeSubpath(scopeRoot, body.from)
          const dstPath = resolveSafeSubpath(scopeRoot, body.to)
          renameSync(srcPath, dstPath)
          ctx.audit('files.rename', `${body.from} -> ${body.to}`)
          await ctx.save()
          return json({ ok: true, from: body.from, to: body.to })
        } catch (e: any) {
          return json({ message: e?.message || 'Rename failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/upload' && ctx.request.method === 'POST') {
        const rel = ctx.url.searchParams.get('path') || ''
        if (!rel.trim()) return json({ message: 'Path required' }, 400)
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          mkdirSync(dirname(target), { recursive: true })
          const buf = Buffer.from(await ctx.request.arrayBuffer())
          writeFileSync(target, buf)
          ctx.audit('files.upload', rel)
          await ctx.save()
          return json({ ok: true, path: rel })
        } catch (e: any) {
          return json({ message: e?.message || 'Upload failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/copy' && ctx.request.method === 'POST') {
        const body = await readBody<{ from?: string; to?: string }>(ctx.request)
        if (!body.from?.trim() || !body.to?.trim()) return json({ message: 'from and to paths required' }, 400)
        try {
          const srcPath = resolveSafeSubpath(scopeRoot, body.from)
          const dstPath = resolveSafeSubpath(scopeRoot, body.to)
          mkdirSync(dirname(dstPath), { recursive: true })
          copyFileSync(srcPath, dstPath)
          ctx.audit('files.copy', `${body.from} -> ${body.to}`)
          await ctx.save()
          return json({ ok: true, from: body.from, to: body.to })
        } catch (e: any) {
          return json({ message: e?.message || 'Copy failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/chmod' && ctx.request.method === 'POST') {
        const body = await readBody<{ path?: string; mode?: string }>(ctx.request)
        if (!body.path?.trim()) return json({ message: 'Path required' }, 400)
        try {
          const target = resolveSafeSubpath(scopeRoot, body.path)
          const mode = parseInt(body.mode || '644', 8)
          chmodSync(target, mode)
          ctx.audit('files.chmod', body.path)
          await ctx.save()
          return json({ ok: true, path: body.path, mode: mode.toString(8) })
        } catch (e: any) {
          return json({ message: e?.message || 'Chmod failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/search' && ctx.request.method === 'POST') {
        const body = await readBody<{ path?: string; query?: string }>(ctx.request)
        const rel = body.path || ''
        const q = (body.query || '').toLowerCase().trim()
        if (!q) return json({ results: [] })
        const results: any[] = []
        const walk = (dir: string, prefix: string, depth: number) => {
          if (depth > 6 || results.length > 200) return
          let items: any[] = []
          try { items = readdirSync(dir, { withFileTypes: true }) } catch { return }
          for (const ent of items) {
            const full = join(dir, ent.name)
            const itemRel = prefix ? prefix + '/' + ent.name : ent.name
            if (ent.name.toLowerCase().includes(q)) {
              try {
                const s = statSync(full)
                results.push({
                  name: ent.name,
                  path: itemRel,
                  kind: ent.isDirectory() ? 'dir' : 'file',
                  size: s.size,
                  updatedAt: s.mtime.toISOString(),
                  mode: (s.mode & 0o777).toString(8).padStart(3, '0')
                })
              } catch {}
            }
            if (ent.isDirectory()) walk(full, itemRel, depth + 1)
          }
        }
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          walk(target, rel.replace(/^\/+/, ''), 0)
          return json({ results })
        } catch (e: any) {
          return json({ message: e?.message || 'Search failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/zip' && ctx.request.method === 'POST') {
        const body = await readBody<{ path?: string; name?: string }>(ctx.request)
        const rel = (body.path || '').replace(/^\/+/, '')
        const archiveName = (body.name || 'archive.zip').replace(/[^a-zA-Z0-9._-]/g, '') || 'archive.zip'
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          const archiveRel = (rel ? rel.replace(/\/+$/, '') + '/' : '') + archiveName
          const res = await runInScope(`zip -qr ${JSON.stringify(archiveRel)} ${JSON.stringify(rel || '.')}`)
          if (!res.ok) return json({ message: res.stderr || 'Zip failed' }, 400)
          ctx.audit('files.zip', `${rel} -> ${archiveRel}`)
          await ctx.save()
          return json({ ok: true, path: archiveRel, mode: res.mode })
        } catch (e: any) {
          return json({ message: e?.message || 'Zip failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/unzip' && ctx.request.method === 'POST') {
        const body = await readBody<{ path?: string; dest?: string }>(ctx.request)
        if (!body.path?.trim()) return json({ message: 'Archive path required' }, 400)
        try {
          const archiveRel = body.path.replace(/^\/+/, '')
          resolveSafeSubpath(scopeRoot, archiveRel)
          const destRel = (body.dest || '').replace(/^\/+/, '')
          if (destRel) resolveSafeSubpath(scopeRoot, destRel)
          const res = await runInScope(
            `unzip -o ${JSON.stringify(archiveRel)}${destRel ? ` -d ${JSON.stringify(destRel)}` : ''}`
          )
          if (!res.ok) return json({ message: res.stderr || 'Unzip failed' }, 400)
          ctx.audit('files.unzip', archiveRel)
          await ctx.save()
          return json({ ok: true, path: archiveRel, dest: destRel, mode: res.mode })
        } catch (e: any) {
          return json({ message: e?.message || 'Unzip failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/info' && ctx.request.method === 'GET') {
        const rel = ctx.url.searchParams.get('path') || ''
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          const st = statSync(target)
          const isDir = st.isDirectory()
          let fileCount = 0
          let dirCount = 0
          if (isDir) {
            const walk = (p: string, depth: number) => {
              if (depth > 12) return
              let items: any[] = []
              try { items = readdirSync(p, { withFileTypes: true }) } catch { return }
              for (const ent of items) {
                if (ent.isDirectory()) { dirCount++; walk(join(p, ent.name), depth + 1) }
                else fileCount++
              }
            }
            walk(target, 0)
          } else {
            fileCount = 1
          }
          return json({
            path: rel,
            kind: isDir ? 'dir' : 'file',
            sizeBytes: st.size,
            sizeMb: isDir ? computeDirectorySizeMb(target) : Math.round((st.size / 1024 / 1024) * 100) / 100,
            mode: (st.mode & 0o777).toString(8).padStart(3, '0'),
            fileCount,
            dirCount,
            updatedAt: st.mtime.toISOString()
          })
        } catch (e: any) {
          return json({ message: e?.message || 'Info failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/move' && ctx.request.method === 'POST') {
        const body = await readBody<{ from?: string; to?: string }>(ctx.request)
        if (!body.from?.trim() || !body.to?.trim()) {
          return json({ message: 'from and to paths required' }, 400)
        }
        try {
          const srcPath = resolveSafeSubpath(scopeRoot, body.from)
          const dstPath = resolveSafeSubpath(scopeRoot, body.to)
          mkdirSync(dirname(dstPath), { recursive: true })
          renameSync(srcPath, dstPath)
          ctx.audit('files.move', `${body.from} -> ${body.to}`)
          await ctx.save()
          return json({ ok: true, from: body.from, to: body.to })
        } catch (e: any) {
          return json({ message: e?.message || 'Move failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files/paste' && ctx.request.method === 'POST') {
        const body = await readBody<{ from?: string; to?: string; mode?: 'copy' | 'move' }>(ctx.request)
        if (!body.from?.trim() || !body.to?.trim()) return json({ message: 'from and to paths required' }, 400)
        try {
          const srcPath = resolveSafeSubpath(scopeRoot, body.from)
          const dstPath = resolveSafeSubpath(scopeRoot, body.to)
          mkdirSync(dirname(dstPath), { recursive: true })
          if (body.mode === 'move') {
            renameSync(srcPath, dstPath)
          } else {
            const st = statSync(srcPath)
            if (st.isDirectory()) {
              // recursive copy via cp -r in system mode; fallback to copyFileSync for files
              const res = await runInScope(`cp -r ${JSON.stringify(body.from)} ${JSON.stringify(body.to)}`)
              if (!res.ok) return json({ message: res.stderr || 'Paste failed' }, 400)
            } else {
              copyFileSync(srcPath, dstPath)
            }
          }
          ctx.audit('files.paste', `${body.from} -> ${body.to} (${body.mode || 'copy'})`)
          await ctx.save()
          return json({ ok: true, from: body.from, to: body.to, mode: body.mode || 'copy' })
        } catch (e: any) {
          return json({ message: e?.message || 'Paste failed' }, 400)
        }
      }

      if (ctx.pathname === '/api/hosting/files' && ctx.request.method === 'DELETE') {
        const rel = ctx.url.searchParams.get('path') || ''
        if (!rel.trim()) return json({ message: 'Cannot delete root' }, 400)
        try {
          const target = resolveSafeSubpath(scopeRoot, rel)
          rmSync(target, { recursive: true, force: true })
          ctx.audit('files.delete', rel)
          await ctx.save()
          return json({ ok: true })
        } catch (e: any) {
          return json({ message: e?.message || 'Delete failed' }, 400)
        }
      }
    }

    // CRON JOBS
    if (ctx.pathname === '/api/hosting/cron' && ctx.request.method === 'GET') {
      const err = requireAuth(ctx)
      if (err) return err
      return json(ctx.state.cronJobs.filter((c) => canAccessTenant(ctx, c.tenantId)))
    }

    if (ctx.pathname === '/api/hosting/cron' && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const body = await readBody<{ tenantId?: string; name?: string; schedule?: string; command?: string }>(
        ctx.request
      )
      if (!body.name?.trim() || !body.schedule?.trim() || !body.command?.trim()) {
        return json({ message: 'name, schedule, command required' }, 400)
      }
      const item = {
        id: randomId('cron_', 6),
        tenantId: resolveTenantScope(ctx, body.tenantId),
        name: body.name.trim(),
        schedule: body.schedule.trim(),
        command: body.command.trim(),
        enabled: true,
        createdAt: new Date().toISOString()
      }
      ctx.state.cronJobs.unshift(item)
      ctx.audit('cron.create', item.name)
      await ctx.save()
      return json(item, 201)
    }

    const cronRunMatch = ctx.pathname.match(/^\/api\/hosting\/cron\/([^/]+)\/run$/)
    if (cronRunMatch && ctx.request.method === 'POST') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(cronRunMatch[1])
      const job = ctx.state.cronJobs.find((c) => c.id === id)
      if (!job) return json({ message: 'Cron job not found' }, 404)
      if (!canAccessTenant(ctx, job.tenantId)) return json({ message: 'Forbidden' }, 403)
      const execRes = await executeWorkspaceCommand(
        ctx.state.panelSettings.execMode,
        ctx.workspaceRoot,
        job.command,
        8000
      )
      job.lastRunAt = new Date().toISOString()
      job.lastStatus = execRes.ok ? 'ok' : 'error'
      job.lastOutput =
        `[exit ${execRes.exitCode}, ${execRes.durationMs}ms] ${(execRes.stdout || execRes.stderr || 'OK').trim()}`.slice(
          0,
          1000
        )
      ctx.audit('cron.run', `${job.name} (${job.lastStatus})`)
      await ctx.save()
      return json({ ...job, execution: execRes })
    }

    const cronPatchMatch = ctx.pathname.match(/^\/api\/hosting\/cron\/([^/]+)$/)
    if (cronPatchMatch && ctx.request.method === 'PATCH') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(cronPatchMatch[1])
      const job = ctx.state.cronJobs.find((c) => c.id === id)
      if (!job) return json({ message: 'Cron job not found' }, 404)
      if (!canAccessTenant(ctx, job.tenantId)) return json({ message: 'Forbidden' }, 403)
      const body = await readBody<{ name?: string; schedule?: string; command?: string; enabled?: boolean }>(ctx.request)
      if (body.name?.trim()) job.name = body.name.trim()
      if (body.schedule?.trim()) job.schedule = body.schedule.trim()
      if (body.command?.trim()) job.command = body.command.trim()
      if (typeof body.enabled === 'boolean') job.enabled = body.enabled
      ctx.audit('cron.update', job.name)
      await ctx.save()
      return json(job)
    }

    const cronMatch = ctx.pathname.match(/^\/api\/hosting\/cron\/([^/]+)$/)
    if (cronMatch && ctx.request.method === 'DELETE') {
      const err = requireAuth(ctx)
      if (err) return err
      const id = decodeURIComponent(cronMatch[1])
      const idx = ctx.state.cronJobs.findIndex((c) => c.id === id)
      if (idx === -1) return json({ message: 'Cron job not found' }, 404)
      if (!canAccessTenant(ctx, ctx.state.cronJobs[idx].tenantId)) return json({ message: 'Forbidden' }, 403)
      const [removedCron] = ctx.state.cronJobs.splice(idx, 1)
      ctx.audit('cron.delete', removedCron?.name || id)
      await ctx.save()
      return json({ ok: true })
    }

    // FIREWALL & SECURITY (ADMIN)
    if (ctx.pathname === '/api/security/firewall' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json({
        wafEnabled: ctx.state.panelSettings.wafEnabled,
        fail2banEnabled: ctx.state.panelSettings.fail2banEnabled,
        rules: ctx.state.firewallRules
      })
    }

    if (ctx.pathname === '/api/security/firewall' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{
        port?: string
        protocol?: 'tcp' | 'udp' | 'both'
        action?: 'allow' | 'deny'
        source?: string
        comment?: string
      }>(ctx.request)
      if (!body.port?.trim()) return json({ message: 'Port required' }, 400)
      const rule = {
        id: randomId('fw_', 6),
        port: body.port.trim(),
        protocol: body.protocol || 'tcp',
        action: body.action || 'allow',
        source: body.source?.trim() || '0.0.0.0/0',
        comment: body.comment?.trim() || '',
        enabled: true,
        createdAt: new Date().toISOString()
      }
      ctx.state.firewallRules.unshift(rule)
      ctx.audit('firewall.add', `${rule.action} ${rule.port}/${rule.protocol}`)
      await ctx.save()
      return json(rule, 201)
    }

    const fwMatch = ctx.pathname.match(/^\/api\/security\/firewall\/([^/]+)$/)
    if (fwMatch && ctx.request.method === 'DELETE') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(fwMatch[1])
      ctx.state.firewallRules = ctx.state.firewallRules.filter((r) => r.id !== id)
      await ctx.save()
      return json({ ok: true })
    }

    return null
  }
}
