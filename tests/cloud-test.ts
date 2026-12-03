import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCloudApp } from '../src/app'

async function callApp(
  app: ReturnType<typeof createCloudApp>,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  return app.handleRequest(new Request(`http://127.0.0.1:8888${path}`, init))
}

function extractSessionCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') || ''
  return raw.split(';')[0]
}

async function runTests() {
  const tempRoot = mkdtempSync(join(tmpdir(), 'phx-cloud-test-'))
  try {
    const app = createCloudApp({
      CLOUD_DATA_FILE: ':memory:',
      CLOUD_WORKSPACE_ROOT: tempRoot,
      CLOUD_ADMIN_USER: 'rootadmin',
      CLOUD_ADMIN_PASS: 'phxcloud123',
      CLOUD_SESSION_SECRET: 'test-cloud-secret',
      PHOENIXSERV_API_URL: 'https://portal.test.local',
      PHOENIXSERV_API_KEY: 'phx_test_cloud_key',
      CLOUD_NODE_UUID: 'node-int-01',
      CLOUD_LICENSE_KEY: 'PHX-CLOUD-PRO-001'
    })

    // 1. Health & Auth guards
    const healthRes = await callApp(app, '/health')
    assert.equal(healthRes.status, 200)
    const healthJson = (await healthRes.json()) as { ok: boolean; modules: string[] }
    assert.equal(healthJson.ok, true)
    assert.ok(healthJson.modules.includes('hosting'))
    assert.ok(healthJson.modules.includes('billing'))

    const unauthState = await callApp(app, '/api/state')
    assert.equal(unauthState.status, 401)

    const loginPage = await callApp(app, '/login')
    assert.equal(loginPage.status, 200)
    const loginHtml = await loginPage.text()
    assert.ok(loginHtml.includes('/api/auth/login'))

    // 2. Admin login + dashboard HTML + module registry
    const badLogin = await callApp(app, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'rootadmin', password: 'wrong' })
    })
    assert.equal(badLogin.status, 401)

    const adminLogin = await callApp(app, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'rootadmin', password: 'phxcloud123' })
    })
    assert.equal(adminLogin.status, 200)
    const adminCookie = extractSessionCookie(adminLogin)
    assert.ok(adminCookie.startsWith('phx_cloud_session='))

    const adminPageRes = await callApp(app, '/admin', { headers: { cookie: adminCookie } })
    assert.equal(adminPageRes.status, 200)
    const adminHtml = await adminPageRes.text()
    assert.ok(adminHtml.includes('WHMCS Billing & Clients'))
    assert.ok(adminHtml.includes('Plugin Store (aaPanel)'))

    // 3. Telemetry & Services lifecycle
    const telRes = await callApp(app, '/api/telemetry', { headers: { cookie: adminCookie } })
    assert.equal(telRes.status, 200)
    const tel = (await telRes.json()) as { cpu: { cores: number }; memory: { totalMb: number } }
    assert.ok(tel.cpu.cores >= 1)
    assert.ok(tel.memory.totalMb > 0)

    const stopSvc = await callApp(app, '/api/services/svc_nginx/stop', {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(stopSvc.status, 200)
    assert.equal(((await stopSvc.json()) as { status: string }).status, 'stopped')

    const startSvc = await callApp(app, '/api/services/svc_nginx/start', {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(startSvc.status, 200)
    assert.equal(((await startSvc.json()) as { status: string }).status, 'running')

    // 4. Websites + Vhost generation + File Manager path traversal protection
    const siteCreate = await callApp(app, '/api/hosting/sites', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        domain: 'shop.acme.test',
        webServer: 'caddy',
        runtimeType: 'php',
        phpVersion: '8.3',
        sslEnabled: true
      })
    })
    assert.equal(siteCreate.status, 201)
    const siteBody = (await siteCreate.json()) as { id: string; domain: string; vhostPreview: string }
    assert.ok(siteBody.vhostPreview.includes('shop.acme.test'))
    assert.ok(existsSync(join(tempRoot, 'vhosts', 'caddy', 'shop.acme.test.conf')))

    const writeFileRes = await callApp(app, '/api/hosting/files/write', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ path: 'ten_demo/shop.acme.test/public/hello.txt', content: 'hi cloud' })
    })
    assert.equal(writeFileRes.status, 200)
    assert.equal(
      readFileSync(join(tempRoot, 'sites', 'ten_demo/shop.acme.test/public/hello.txt'), 'utf8'),
      'hi cloud'
    )

    const traversalRes = await callApp(app, '/api/hosting/files?path=../../etc/passwd', {
      headers: { cookie: adminCookie }
    })
    assert.equal(traversalRes.status, 400)

    // File manager power features: info, move, zip, unzip
    const infoRes = await callApp(app, '/api/hosting/files/info?path=ten_demo/shop.acme.test', {
      headers: { cookie: adminCookie }
    })
    assert.equal(infoRes.status, 200)
    const infoJson = (await infoRes.json()) as { sizeMb: number; kind: string }
    assert.equal(infoJson.kind, 'dir')
    assert.ok(infoJson.sizeMb >= 0)

    const copyRes = await callApp(app, '/api/hosting/files/copy', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        from: 'ten_demo/shop.acme.test/public/hello.txt',
        to: 'ten_demo/shop.acme.test/public/hello_copy.txt'
      })
    })
    assert.equal(copyRes.status, 200)

    const moveRes = await callApp(app, '/api/hosting/files/move', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        from: 'ten_demo/shop.acme.test/public/hello_copy.txt',
        to: 'ten_demo/shop.acme.test/public/hello_moved.txt'
      })
    })
    assert.equal(moveRes.status, 200)
    assert.ok(
      existsSync(join(tempRoot, 'sites', 'ten_demo/shop.acme.test/public/hello_moved.txt'))
    )
    assert.ok(
      existsSync(join(tempRoot, 'sites', 'ten_demo/shop.acme.test/public/hello.txt'))
    )

    const zipRes = await callApp(app, '/api/hosting/files/zip', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ path: 'ten_demo/shop.acme.test', name: 'backup.zip' })
    })
    assert.equal(zipRes.status, 200)

    const unzipRes = await callApp(app, '/api/hosting/files/unzip', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        path: 'ten_demo/shop.acme.test/backup.zip',
        dest: 'ten_demo/shop.acme.test/restored'
      })
    })
    assert.equal(unzipRes.status, 200)

    // DB manager power features: create -> rotate password -> phpMyAdmin -> export
    const dbCreate = await callApp(app, '/api/hosting/databases', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ name: 'appdb', engine: 'mysql', username: 'appdb_usr' })
    })
    assert.equal(dbCreate.status, 201)
    const dbJson = (await dbCreate.json()) as { id: string }
    const dbPatch = await callApp(app, `/api/hosting/databases/${dbJson.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ rotatePassword: true })
    })
    assert.equal(dbPatch.status, 200)
    const dbPatchJson = (await dbPatch.json()) as { generatedPassword?: string }
    assert.ok(dbPatchJson.generatedPassword)

    const pmaRes = await callApp(app, `/api/hosting/databases/${dbJson.id}/phpmyadmin`, {
      headers: { cookie: adminCookie }
    })
    assert.equal(pmaRes.status, 200)
    const pmaJson = (await pmaRes.json()) as { url: string }
    assert.ok(pmaJson.url.includes('phpmyadmin'))

    const dbExport = await callApp(app, `/api/hosting/databases/${dbJson.id}/export`, {
      headers: { cookie: adminCookie }
    })
    assert.ok(dbExport.status === 200 || dbExport.status === 400)

    // 5. Client login & RBAC scoping + WHMCS Order -> Invoice Pay -> Auto Provisioning
    const clientLogin = await callApp(app, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'client1', password: 'client123' })
    })
    assert.equal(clientLogin.status, 200)
    const clientCookie = extractSessionCookie(clientLogin)

    const clientAdminOnly = await callApp(app, '/api/services/svc_nginx/restart', {
      method: 'POST',
      headers: { cookie: clientCookie }
    })
    assert.equal(clientAdminOnly.status, 403)

    const clientPageRes = await callApp(app, '/client', { headers: { cookie: clientCookie } })
    assert.equal(clientPageRes.status, 200)

    const orderRes = await callApp(app, '/api/billing/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: clientCookie },
      body: JSON.stringify({
        planId: 'plan_business',
        domain: 'autoprov.example.com',
        billingCycle: 'monthly'
      })
    })
    assert.equal(orderRes.status, 201)
    const orderJson = (await orderRes.json()) as {
      order: { id: string; status: string }
      invoice: { id: string; status: string }
    }
    assert.equal(orderJson.invoice.status, 'unpaid')

    const payRes = await callApp(app, `/api/billing/invoices/${orderJson.invoice.id}/pay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: clientCookie },
      body: JSON.stringify({ paymentMethod: 'card' })
    })
    assert.equal(payRes.status, 200)
    const payJson = (await payRes.json()) as {
      invoice: { status: string }
      provisionedSite: { domain: string } | null
    }
    assert.equal(payJson.invoice.status, 'paid')
    assert.equal(payJson.provisionedSite?.domain, 'autoprov.example.com')

    // 6. Pro Plugin gating BEFORE license verification vs AFTER license verification via Portal mock
    const proPluginBlocked = await callApp(app, '/api/plugins/nginx-waf/install', {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(proPluginBlocked.status, 403)

    const originalFetch = globalThis.fetch
    try {
      globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
        const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
        if (urlStr.endsWith('/api/cloud/license/verify')) {
          return new Response(
            JSON.stringify({
              code: 200,
              data: {
                valid: true,
                plan: 'pro',
                maxTenants: 100,
                maxDomains: 500,
                proPluginsEnabled: true,
                whmcsBillingEnabled: true
              }
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        if (urlStr.endsWith('/api/cloud/plugins')) {
          return new Response(
            JSON.stringify({
              code: 200,
              data: [
                {
                  slug: 'waf-shield-pro',
                  name: 'WAF Shield Pro',
                  category: 'security',
                  version: '2.0.0',
                  tier: 'pro',
                  description: 'Real-time OWASP WAF filter'
                }
              ]
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        if (urlStr.endsWith('/api/cloud/heartbeat')) {
          return new Response(
            JSON.stringify({ code: 200, data: { nodeUuid: 'node-int-01', status: 'online' } }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        if (urlStr.includes('/api/version/fetch')) {
          return new Response(
            JSON.stringify({
              code: 200,
              data: [{ version: '2.10.2' }, { version: '2.9.1' }]
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        return originalFetch(input as any, init)
      }

      const verifyRes = await callApp(app, '/api/portal/license/verify', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(verifyRes.status, 200)
      const verifyBody = (await verifyRes.json()) as {
        ok: boolean
        portal: {
          entitlement: { plan: string; valid: boolean; proPluginsEnabled: boolean }
        }
      }
      assert.equal(verifyBody.ok, true)
      assert.equal(verifyBody.portal.entitlement.plan, 'pro')
      assert.equal(verifyBody.portal.entitlement.valid, true)
      assert.equal(verifyBody.portal.entitlement.proPluginsEnabled, true)

      const proPluginUnlocked = await callApp(app, '/api/plugins/nginx-waf/install', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(proPluginUnlocked.status, 200)

      const syncPlgRes = await callApp(app, '/api/plugins/sync', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(syncPlgRes.status, 200)
      const syncPlgBody = (await syncPlgRes.json()) as {
        ok: boolean
        plugins: Array<{ slug: string }>
      }
      assert.equal(syncPlgBody.ok, true)
      assert.ok(syncPlgBody.plugins.some((p) => p.slug === 'waf-shield-pro'))

      const hbRes = await callApp(app, '/api/portal/heartbeat', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(hbRes.status, 200)
    } finally {
      globalThis.fetch = originalFetch
    }

    // 7. Cron run, backup snapshot, firewall add, and export check
    const cronCreate = await callApp(app, '/api/hosting/cron', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        name: 'DB Backup Nightly',
        schedule: '0 2 * * *',
        command: 'mysqldump --all-databases'
      })
    })
    assert.equal(cronCreate.status, 201)
    const cronJson = (await cronCreate.json()) as { id: string }
    const cronRun = await callApp(app, `/api/hosting/cron/${cronJson.id}/run`, {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(cronRun.status, 200)

    const bkpCreate = await callApp(app, '/api/backups', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ scope: 'full', label: 'Integration Snapshot' })
    })
    assert.equal(bkpCreate.status, 201)
    const bkpJson = (await bkpCreate.json()) as { id: string; fileName: string; sha256: string }
    assert.ok(bkpJson.fileName && bkpJson.sha256)
    assert.ok(existsSync(join(tempRoot, 'backups', bkpJson.fileName)))

    const bkpDownload = await callApp(app, `/api/backups/${bkpJson.id}/download`, {
      headers: { cookie: adminCookie }
    })
    assert.equal(bkpDownload.status, 200)

    const bkpRestore = await callApp(app, `/api/backups/${bkpJson.id}/restore`, {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(bkpRestore.status, 200)

    const fwAdd = await callApp(app, '/api/security/firewall', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ port: '6379', protocol: 'tcp', action: 'deny', comment: 'Block public Redis' })
    })
    assert.equal(fwAdd.status, 201)

    // 8. Service probe, logs, config editor
    const probeRes = await callApp(app, '/api/services/probe', {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(probeRes.status, 200)

    const svcLogsRes = await callApp(app, '/api/services/svc_nginx/logs', {
      headers: { cookie: adminCookie }
    })
    assert.equal(svcLogsRes.status, 200)
    const svcLogsJson = (await svcLogsRes.json()) as { logs: string }
    assert.ok(svcLogsJson.logs.includes('nginx.service'))

    const svcCfgGet = await callApp(app, '/api/services/svc_nginx/config', {
      headers: { cookie: adminCookie }
    })
    assert.equal(svcCfgGet.status, 200)
    const svcCfgPut = await callApp(app, '/api/services/svc_nginx/config', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ content: 'worker_processes 2;\n' })
    })
    assert.equal(svcCfgPut.status, 200)

    // 9. One-Click App Deploy, SSL PEM artifacts, Vhost Editor & File Rename
    const deployRes = await callApp(app, `/api/hosting/sites/${siteBody.id}/deploy-app`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ template: 'wordpress' })
    })
    assert.equal(deployRes.status, 200)
    assert.ok(existsSync(join(tempRoot, 'sites', 'ten_demo/shop.acme.test/public/wp-config-sample.php')))

    const sslIssueRes = await callApp(app, `/api/hosting/sites/${siteBody.id}/ssl`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ issuer: 'letsencrypt', forceHttps: true })
    })
    assert.equal(sslIssueRes.status, 200)
    assert.ok(existsSync(join(tempRoot, 'ssl', 'shop.acme.test', 'fullchain.pem')))

    const vhostGet = await callApp(app, `/api/hosting/sites/${siteBody.id}/vhost`, {
      headers: { cookie: adminCookie }
    })
    assert.equal(vhostGet.status, 200)
    const vhostPut = await callApp(app, `/api/hosting/sites/${siteBody.id}/vhost`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ content: 'shop.acme.test {\n  respond "custom"\n}\n' })
    })
    assert.equal(vhostPut.status, 200)

    const renameRes = await callApp(app, '/api/hosting/files/rename', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({
        from: 'ten_demo/shop.acme.test/public/hello.txt',
        to: 'ten_demo/shop.acme.test/public/hello-renamed.txt'
      })
    })
    assert.equal(renameRes.status, 200)
    assert.ok(existsSync(join(tempRoot, 'sites', 'ten_demo/shop.acme.test/public/hello-renamed.txt')))

    // 10. DNS Zones, BIND zone export & Email Accounts
    const dnsCreate = await callApp(app, '/api/dns/zones', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: clientCookie },
      body: JSON.stringify({ domain: 'clientzone.test', ipAddress: '203.0.113.10' })
    })
    assert.equal(dnsCreate.status, 201)
    const dnsJson = (await dnsCreate.json()) as { id: string; bindPreview: string }
    assert.ok(dnsJson.bindPreview.includes('$ORIGIN clientzone.test.'))

    const recAdd = await callApp(app, `/api/dns/zones/${dnsJson.id}/records`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: clientCookie },
      body: JSON.stringify({ type: 'CNAME', name: 'api', value: 'clientzone.test.' })
    })
    assert.equal(recAdd.status, 201)

    const bindRes = await callApp(app, `/api/dns/zones/${dnsJson.id}/bind`, {
      headers: { cookie: clientCookie }
    })
    assert.equal(bindRes.status, 200)
    assert.ok((await bindRes.text()).includes('IN CNAME clientzone.test.'))

    const mailCreate = await callApp(app, '/api/email/accounts', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: clientCookie },
      body: JSON.stringify({ address: 'support@clientzone.test', quotaMb: 2048 })
    })
    assert.equal(mailCreate.status, 201)

    // 11. System monitor, Web Terminal & Docker containers
    const portsRes = await callApp(app, '/api/system/ports', { headers: { cookie: adminCookie } })
    assert.equal(portsRes.status, 200)
    const procsRes = await callApp(app, '/api/system/processes', { headers: { cookie: adminCookie } })
    assert.equal(procsRes.status, 200)

    const termEcho = await callApp(app, '/api/system/terminal', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ command: 'echo hello_terminal' })
    })
    assert.equal(termEcho.status, 200)
    const termJson = (await termEcho.json()) as { ok: boolean; stdout: string }
    assert.equal(termJson.ok, true)
    assert.ok(termJson.stdout.includes('hello_terminal'))

    const cntCreate = await callApp(app, '/api/docker/containers', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ name: 'worker-1', image: 'node:22-alpine', ports: '4000:4000' })
    })
    assert.equal(cntCreate.status, 201)
    const cntJson = (await cntCreate.json()) as { id: string }
    const cntStop = await callApp(app, `/api/docker/containers/${cntJson.id}/stop`, {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(cntStop.status, 200)
    assert.equal(((await cntStop.json()) as { status: string }).status, 'exited')

    // 12. Plugin execution (Fail2Ban & Nginx WAF) + Billing Receipt, Usage Recalc & Webhook
    const f2bExec = await callApp(app, '/api/plugins/fail2ban-shield/execute', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ ip: '198.51.100.77' })
    })
    assert.equal(f2bExec.status, 200)

    const wafExec = await callApp(app, '/api/plugins/nginx-waf/execute', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ rateLimitRps: 75 })
    })
    assert.equal(wafExec.status, 200)
    assert.ok(existsSync(join(tempRoot, 'vhosts', 'waf.conf')))

    const receiptRes = await callApp(app, `/api/billing/invoices/${orderJson.invoice.id}/receipt`, {
      headers: { cookie: clientCookie }
    })
    assert.equal(receiptRes.status, 200)
    assert.ok((await receiptRes.text()).includes('PAID'))

    const recalcRes = await callApp(app, '/api/billing/recalc-usage', {
      method: 'POST',
      headers: { cookie: adminCookie }
    })
    assert.equal(recalcRes.status, 200)

    // 13. Auto-detect & Auto-add latest runtime versions + Panel update notification + 1-click runtime upgrade
    const origFetch2 = globalThis.fetch
    try {
      globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
        const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
        if (urlStr.endsWith('/api/cloud/check_update')) {
          return new Response(
            JSON.stringify({
              code: 200,
              data: {
                version: '1.3.0',
                updateAvailable: true,
                releaseUrl: 'https://github.com/kangpcode/phoenixserv/releases/tag/phxserv-cloud-v1.1.3'
              }
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        if (urlStr.endsWith('/api/version/fetch')) {
          const reqBody = init?.body ? JSON.parse(String(init.body)) : {}
          if (reqBody.app === 'php') {
            return new Response(
              JSON.stringify({
                code: 200,
                data: [
                  {
                    version: '8.4.99',
                    mVersion: '8.4',
                    url: 'https://dl.static-php.dev/static-php-cli/bulk/php-8.4.99-fpm-linux-x86_64.tar.gz'
                  }
                ]
              }),
              { status: 200, headers: { 'content-type': 'application/json' } }
            )
          }
          return new Response(JSON.stringify({ code: 200, data: [] }), {
            status: 200,
            headers: { 'content-type': 'application/json' }
          })
        }
        if (urlStr.endsWith('/api/cloud/plugins')) {
          return new Response(JSON.stringify({ code: 200, data: [] }), {
            status: 200,
            headers: { 'content-type': 'application/json' }
          })
        }
        if (
          urlStr.endsWith('/api/cloud/license/verify') ||
          urlStr.endsWith('/api/cloud/heartbeat')
        ) {
          return new Response(JSON.stringify({ code: 200, data: { valid: true, plan: 'pro', proPluginsEnabled: true } }), {
            status: 200,
            headers: { 'content-type': 'application/json' }
          })
        }
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      }

      const autoSyncRes = await callApp(app, '/api/portal/auto-sync-all', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(autoSyncRes.status, 200)
      const autoSyncJson = (await autoSyncRes.json()) as {
        panelUpdate: { updateAvailable: boolean; latestVersion: string }
        catalog: { autoAddedCount: number }
      }
      assert.equal(autoSyncJson.panelUpdate.updateAvailable, true)
      assert.equal(autoSyncJson.panelUpdate.latestVersion, '1.3.0')
      assert.ok(autoSyncJson.catalog.autoAddedCount >= 1)

      const upgPhp = await callApp(app, '/api/services/svc_php83/upgrade-latest', {
        method: 'POST',
        headers: { cookie: adminCookie }
      })
      assert.equal(upgPhp.status, 200)
      const upgPhpJson = (await upgPhp.json()) as {
        installedVersion: string
        updateAvailable: boolean
        availableVersions: Array<{ version: string }>
      }
      assert.equal(upgPhpJson.installedVersion, '8.4.99')
      assert.equal(upgPhpJson.updateAvailable, false)
      // Older versions preserved!
      assert.ok(upgPhpJson.availableVersions.some((v) => v.version === '8.3.17'))
    } finally {
      globalThis.fetch = origFetch2
    }

    const expRes = await callApp(app, '/api/export', { headers: { cookie: adminCookie } })
    assert.equal(expRes.status, 200)

    console.log('phxserv-cloud-test: all assertions passed')
  } finally {
    rmSync(tempRoot, { recursive: true, force: true })
  }
}

runTests().catch((err) => {
  console.error(err)
  process.exit(1)
})
