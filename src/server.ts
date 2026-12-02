import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createCloudApp } from './app'
import { autoSyncAllWithPortal } from './core/portalClient'

const port = Number(process.env.PORT || 8888)
const host = process.env.HOST || '0.0.0.0'

const app = createCloudApp()

function readIncomingBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function nodeToWebRequest(req: IncomingMessage): Promise<Request> {
  const proto = (req.headers['x-forwarded-proto'] as string) || 'http'
  const reqHost = req.headers.host || `127.0.0.1:${port}`
  const url = `${proto}://${reqHost}${req.url || '/'}`

  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) {
      for (const item of v) headers.append(k, item)
    } else if (typeof v === 'string') {
      headers.set(k, v)
    }
  }

  const method = (req.method || 'GET').toUpperCase()
  const hasBody = method !== 'GET' && method !== 'HEAD'
  const bodyBuf = hasBody ? await readIncomingBody(req) : undefined

  return new Request(url, {
    method,
    headers,
    body: bodyBuf && bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined
  })
}

async function sendWebResponse(webRes: Response, res: ServerResponse): Promise<void> {
  res.statusCode = webRes.status
  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') {
      const existing = res.getHeader('set-cookie')
      if (Array.isArray(existing)) {
        res.setHeader('set-cookie', [...existing, value])
      } else if (typeof existing === 'string') {
        res.setHeader('set-cookie', [existing, value])
      } else {
        res.setHeader('set-cookie', value)
      }
    } else {
      res.setHeader(key, value)
    }
  })

  const buf = Buffer.from(await webRes.arrayBuffer())
  res.end(buf)
}

const server = createServer(async (req, res) => {
  try {
    const webReq = await nodeToWebRequest(req)
    const webRes = await app.handleRequest(webReq)
    await sendWebResponse(webRes, res)
  } catch (error) {
    console.error('[phxserv-cloud] unhandled error:', error)
    res.statusCode = 500
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ message: 'Internal Server Error' }))
  }
})

server.listen(port, host, () => {
  console.log(
    `PhoeniXServ Cloud Panel listening on http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}`
  )
})

const autoSyncTimer = setInterval(
  async () => {
    try {
      const st = app.store.load()
      if (st.panelSettings.autoSyncCatalog !== false) {
        await autoSyncAllWithPortal(st)
        await app.store.save()
      }
    } catch {
      // background sync failure ignored
    }
  },
  6 * 60 * 60 * 1000
)
autoSyncTimer.unref()
