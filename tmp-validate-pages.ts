import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createCloudApp } from './src/app'

async function main() {
  const app = createCloudApp({
    CLOUD_DATA_FILE: ':memory:',
    CLOUD_WORKSPACE_ROOT: mkdtempSync(join(tmpdir(), 'phx-pages-')),
    CLOUD_ADMIN_USER: 'rootadmin',
    CLOUD_ADMIN_PASS: 'phxcloud123',
    CLOUD_SESSION_SECRET: 'validate-secret',
    CLOUD_MODE: 'business'
  })
  const login = await app.handleRequest(
    new Request('http://127.0.0.1:8888/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'rootadmin', password: 'phxcloud123' })
    })
  )
  const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
  const routes = ['/login', '/admin', '/client', '/reseller', '/setup', '/status']
  const outDir = mkdtempSync(join(tmpdir(), 'phx-scripts-'))
  let index = 0
  for (const route of routes) {
    const res = await app.handleRequest(new Request(`http://127.0.0.1:8888${route}`, { headers: { cookie } }))
    const html = await res.text()
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    if (!scripts.length) console.log(route, 'no inline script')
    for (const script of scripts) {
      const file = join(outDir, `script-${index++}.js`)
      writeFileSync(file, script, 'utf8')
      try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
      } catch (err: any) {
        console.error('SYNTAX FAIL', route, file)
        console.error(String(err.stderr || err.message).slice(0, 2000))
        process.exitCode = 1
      }
    }
    console.log(route, 'status', res.status, 'scripts', scripts.length)
  }
}

main()
