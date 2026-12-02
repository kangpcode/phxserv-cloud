import { execFile } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { promisify } from 'node:util'
import { randomId } from '../core/auth'
import {
  executeWorkspaceCommand,
  listHostProcesses,
  listListeningPorts,
  probeHostService,
  signalHostProcess
} from '../core/executor'
import { json, readBody, requireAdmin, resolveSafeSubpath } from '../core/http'
import type { CloudModule, ContainerItem } from '../types'

const execFileAsync = promisify(execFile)

export const systemOpsModule: CloudModule = {
  id: 'system-ops',
  name: 'System Monitor, Terminal & Containers',
  version: '1.0.0',
  description: 'Host process/port inspection, Docker/container manager, and admin terminal console.',
  async handle(ctx) {
    if (ctx.pathname === '/api/system/ports' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(listListeningPorts())
    }

    if (ctx.pathname === '/api/system/processes' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      return json(listHostProcesses(40))
    }

    const killMatch = ctx.pathname.match(/^\/api\/system\/processes\/(\d+)\/kill$/)
    if (killMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const pid = Number(killMatch[1])
      const body = await readBody<{ signal?: 'SIGTERM' | 'SIGKILL' }>(ctx.request)
      const sig = body.signal === 'SIGKILL' ? 'SIGKILL' : 'SIGTERM'
      const res = signalHostProcess(pid, sig)
      if (!res.ok) return json(res, 400)
      ctx.audit('system.process_kill', `${pid}:${sig}`)
      await ctx.save()
      return json(res)
    }

    if (ctx.pathname === '/api/system/terminal/browse' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const rel = ctx.url.searchParams.get('path') || ''
      try {
        const target = resolveSafeSubpath(ctx.workspaceRoot, rel)
        const st = statSync(target)
        if (st.isFile()) {
          return json({ kind: 'file', path: rel.replace(/^\/+/, ''), name: target.split('/').pop() || '' })
        }
        const entries = readdirSync(target, { withFileTypes: true }).map((ent) => {
          const s = statSync(target + '/' + ent.name)
          return { name: ent.name, kind: ent.isDirectory() ? 'dir' : 'file', size: s.size }
        })
        return json({ kind: 'dir', path: rel.replace(/^\/+/, ''), entries })
      } catch (e: any) {
        return json({ message: e?.message || 'Browse failed' }, 400)
      }
    }

    if (ctx.pathname === '/api/system/terminal' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ command?: string; cwd?: string }>(ctx.request)
      if (!body.command?.trim()) return json({ message: 'Command required' }, 400)
      const res = await executeWorkspaceCommand(
        ctx.state.panelSettings.execMode,
        ctx.workspaceRoot,
        body.command,
        8000,
        body.cwd || ''
      )
      ctx.audit('system.terminal', body.command.trim().slice(0, 80))
      await ctx.save()
      return json(res)
    }

    // DOCKER / CONTAINERS
    if (ctx.pathname === '/api/docker/containers' && ctx.request.method === 'GET') {
      const err = requireAdmin(ctx)
      if (err) return err
      const dockerProbe = probeHostService('docker')
      const liveContainers: ContainerItem[] = []
      if (dockerProbe.found && dockerProbe.binaryPath) {
        try {
          const { stdout } = await execFileAsync(
            dockerProbe.binaryPath,
            ['ps', '-a', '--format', '{{.ID}}|{{.Names}}|{{.Image}}|{{.Ports}}|{{.State}}'],
            { timeout: 3000 }
          )
          for (const line of stdout.trim().split('\n').filter(Boolean)) {
            const [id, name, image, ports, st] = line.split('|')
            liveContainers.push({
              id: id || randomId('dkr_', 4),
              name: name || id,
              image: image || 'unknown',
              ports: ports || '-',
              status: st === 'running' ? 'running' : st === 'paused' ? 'paused' : 'exited',
              runtime: 'docker',
              createdAt: new Date().toISOString()
            })
          }
        } catch {
          // daemon unavailable/permission denied; fall back cleanly to panel container registry
        }
      }
      return json({
        dockerAvailable: dockerProbe.found,
        dockerVersion: dockerProbe.versionText,
        live: liveContainers,
        managed: ctx.state.containers
      })
    }

    if (ctx.pathname === '/api/docker/containers' && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const body = await readBody<{ name?: string; image?: string; ports?: string }>(ctx.request)
      if (!body.name?.trim() || !body.image?.trim()) {
        return json({ message: 'Container name and image required' }, 400)
      }
      const container: ContainerItem = {
        id: randomId('cnt_', 6),
        name: body.name.trim(),
        image: body.image.trim(),
        ports: body.ports?.trim() || '-',
        status: 'running',
        runtime: ctx.state.panelSettings.execMode === 'systemd' ? 'docker' : 'sandbox',
        createdAt: new Date().toISOString()
      }
      ctx.state.containers.unshift(container)
      ctx.audit('docker.create', `${container.name} (${container.image})`)
      await ctx.save()
      return json(container, 201)
    }

    const cntActionMatch = ctx.pathname.match(
      /^\/api\/docker\/containers\/([^/]+)\/(start|stop|restart|remove)$/
    )
    if (cntActionMatch && ctx.request.method === 'POST') {
      const err = requireAdmin(ctx)
      if (err) return err
      const id = decodeURIComponent(cntActionMatch[1])
      const action = cntActionMatch[2]
      const idx = ctx.state.containers.findIndex((c) => c.id === id || c.name === id)
      if (idx === -1) return json({ message: 'Container not found' }, 404)
      if (action === 'remove') {
        const [removed] = ctx.state.containers.splice(idx, 1)
        ctx.audit('docker.remove', removed.name)
        await ctx.save()
        return json({ ok: true })
      }
      ctx.state.containers[idx].status =
        action === 'stop' ? 'exited' : 'running'
      ctx.audit(`docker.${action}`, ctx.state.containers[idx].name)
      await ctx.save()
      return json(ctx.state.containers[idx])
    }

    return null
  }
}
