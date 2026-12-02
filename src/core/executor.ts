import { execFile, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { resolveSafeSubpath } from './http'

const execFileAsync = promisify(execFile)

export interface ExecCommandResult {
  ok: boolean
  mode: 'dry-run' | 'systemd'
  exitCode: number
  stdout: string
  stderr: string
  durationMs: number
}

export interface HostBinaryProbe {
  found: boolean
  binaryPath?: string
  versionText?: string
  activeInSystemd?: boolean
}

export interface ListeningPortInfo {
  protocol: string
  localAddress: string
  port: number
  state: string
}

export interface HostProcessInfo {
  pid: number
  ppid: number
  command: string
  cpuPct: number
  memPct: number
  rssKb: number
}

const SERVICE_BINARY_MAP: Record<string, { bins: string[]; verArg: string[]; systemdUnit: string }> = {
  nginx: { bins: ['nginx', '/usr/sbin/nginx'], verArg: ['-v'], systemdUnit: 'nginx' },
  caddy: { bins: ['caddy', '/usr/bin/caddy'], verArg: ['version'], systemdUnit: 'caddy' },
  apache: { bins: ['apache2', 'httpd', '/usr/sbin/apache2'], verArg: ['-v'], systemdUnit: 'apache2' },
  php: { bins: ['php', 'php8.3', 'php-fpm8.3'], verArg: ['-v'], systemdUnit: 'php8.3-fpm' },
  mysql: { bins: ['mariadbd', 'mysqld', 'mysql'], verArg: ['--version'], systemdUnit: 'mariadb' },
  mariadb: { bins: ['mariadbd', 'mariadb', 'mysqld'], verArg: ['--version'], systemdUnit: 'mariadb' },
  postgresql: { bins: ['psql', 'postgres'], verArg: ['--version'], systemdUnit: 'postgresql' },
  redis: { bins: ['redis-server', 'redis-cli'], verArg: ['--version'], systemdUnit: 'redis-server' },
  node: { bins: ['node'], verArg: ['-v'], systemdUnit: 'node' },
  python: { bins: ['python3'], verArg: ['--version'], systemdUnit: 'python3' },
  docker: { bins: ['docker'], verArg: ['--version'], systemdUnit: 'docker' }
}

function findBinaryPath(candidates: string[]): string | undefined {
  for (const bin of candidates) {
    if (bin.startsWith('/')) {
      if (existsSync(bin)) return bin
      continue
    }
    try {
      const out = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
        .trim()
        .split('\n')[0]
      if (out) return out
    } catch {
      // ignore missing binary
    }
  }
  return undefined
}

export function probeHostService(app: string): HostBinaryProbe {
  const spec = SERVICE_BINARY_MAP[app] || { bins: [app], verArg: ['--version'], systemdUnit: app }
  const binaryPath = findBinaryPath(spec.bins)
  if (!binaryPath) {
    return { found: false }
  }
  let versionText = ''
  try {
    versionText = execFileSync(binaryPath, spec.verArg, {
      encoding: 'utf8',
      timeout: 2500,
      stdio: ['ignore', 'pipe', 'pipe']
    })
      .trim()
      .split('\n')[0]
  } catch (err: any) {
    const combined = `${err?.stdout || ''}${err?.stderr || ''}`.trim()
    versionText = combined.split('\n')[0] || ''
  }

  let activeInSystemd = false
  try {
    const statusOut = execFileSync('systemctl', ['is-active', spec.systemdUnit], {
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
    activeInSystemd = statusOut === 'active'
  } catch {
    activeInSystemd = false
  }

  return {
    found: true,
    binaryPath,
    versionText: versionText || undefined,
    activeInSystemd
  }
}

export function listListeningPorts(): ListeningPortInfo[] {
  const results: ListeningPortInfo[] = []
  const parseProc = (file: string, proto: string) => {
    try {
      const raw = readFileSync(file, 'utf8')
      const lines = raw.trim().split('\n').slice(1)
      for (const line of lines) {
        const cols = line.trim().split(/\s+/)
        if (cols.length < 4) continue
        const stateHex = cols[3]
        if (stateHex !== '0A') continue // 0A = TCP_LISTEN
        const [addrHex, portHex] = cols[1].split(':')
        const port = parseInt(portHex || '0', 16)
        if (!port) continue
        let localAddress = '0.0.0.0'
        if (addrHex && addrHex.length === 8) {
          const bytes = [
            parseInt(addrHex.slice(6, 8), 16),
            parseInt(addrHex.slice(4, 6), 16),
            parseInt(addrHex.slice(2, 4), 16),
            parseInt(addrHex.slice(0, 2), 16)
          ]
          localAddress = bytes.join('.')
        } else if (addrHex && addrHex.length === 32) {
          localAddress = addrHex.endsWith('00000001') ? '::1' : '::'
        }
        results.push({ protocol: proto, localAddress, port, state: 'LISTEN' })
      }
    } catch {
      // non-Linux or unreadable /proc
    }
  }
  parseProc('/proc/net/tcp', 'tcp')
  parseProc('/proc/net/tcp6', 'tcp6')
  return results.sort((a, b) => a.port - b.port)
}

export function listHostProcesses(limit = 35): HostProcessInfo[] {
  try {
    const out = execFileSync(
      'ps',
      ['-eo', 'pid=,ppid=,comm=,%cpu=,%mem=,rss=', '--sort=-%cpu'],
      { encoding: 'utf8', timeout: 3000 }
    )
    return out
      .trim()
      .split('\n')
      .filter(Boolean)
      .slice(0, limit)
      .map((line) => {
        const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)$/)
        if (!m) return null
        return {
          pid: Number(m[1]),
          ppid: Number(m[2]),
          command: m[3],
          cpuPct: Number(m[4]),
          memPct: Number(m[5]),
          rssKb: Number(m[6])
        }
      })
      .filter((x): x is HostProcessInfo => x !== null)
  } catch {
    return []
  }
}

export function signalHostProcess(pid: number, sig: 'SIGTERM' | 'SIGKILL' = 'SIGTERM'): {
  ok: boolean
  message: string
} {
  if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid) {
    return { ok: false, message: 'Protected or invalid PID' }
  }
  try {
    process.kill(pid, sig)
    return { ok: true, message: `Sent ${sig} to PID ${pid}` }
  } catch (err: any) {
    return { ok: false, message: err?.message || 'Failed to signal process' }
  }
}

export async function controlServiceUnit(
  execMode: 'dry-run' | 'systemd',
  workspaceRoot: string,
  app: string,
  action: 'start' | 'stop' | 'restart'
): Promise<{ ok: boolean; output: string }> {
  const logDir = join(workspaceRoot, 'logs')
  mkdirSync(logDir, { recursive: true })
  const logFile = join(logDir, `${app}.log`)
  const ts = new Date().toISOString()

  if (execMode === 'systemd') {
    const unit = SERVICE_BINARY_MAP[app]?.systemdUnit || app
    try {
      const { stdout, stderr } = await execFileAsync('systemctl', [action, unit], { timeout: 10000 })
      const msg = `[${ts}] systemctl ${action} ${unit}: OK ${stdout} ${stderr}`.trim()
      appendFileSync(logFile, `${msg}\n`, 'utf8')
      return { ok: true, output: msg }
    } catch (err: any) {
      const msg = `[${ts}] systemctl ${action} ${unit} FAILED: ${err?.stderr || err?.message || ''}`.trim()
      appendFileSync(logFile, `${msg}\n`, 'utf8')
      return { ok: false, output: msg }
    }
  }

  const msg = `[${ts}] [dry-run] ${app}.service transition -> ${action}`
  appendFileSync(logFile, `${msg}\n`, 'utf8')
  return { ok: true, output: msg }
}

export function readServiceLogLines(
  execMode: 'dry-run' | 'systemd',
  workspaceRoot: string,
  app: string,
  lines = 80
): string {
  const sandboxLog = join(workspaceRoot, 'logs', `${app}.log`)
  if (execMode === 'systemd') {
    const unit = SERVICE_BINARY_MAP[app]?.systemdUnit || app
    try {
      const out = execFileSync('journalctl', ['-u', unit, '-n', String(lines), '--no-pager'], {
        encoding: 'utf8',
        timeout: 3000
      })
      if (out.trim()) return out
    } catch {
      // fall through to sandbox log
    }
  }
  if (existsSync(sandboxLog)) {
    const content = readFileSync(sandboxLog, 'utf8').trim().split('\n')
    return content.slice(-lines).join('\n')
  }
  return `No log entries yet for ${app}. Start or restart the service to record logs.`
}

const DRY_RUN_SAFE_BINS = new Set([
  'ls',
  'pwd',
  'date',
  'uname',
  'uptime',
  'df',
  'free',
  'whoami',
  'id',
  'node',
  'php',
  'nginx',
  'caddy',
  'cat',
  'head',
  'tail',
  'wc',
  'echo',
  'mkdir',
  'touch',
  'env'
])

function splitSimpleArgs(cmd: string): string[] {
  const parts: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i]
    if (quote) {
      if (ch === quote) quote = null
      else current += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (current) {
        parts.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current) parts.push(current)
  return parts
}

export async function executeWorkspaceCommand(
  execMode: 'dry-run' | 'systemd',
  workspaceRoot: string,
  rawCommand: string,
  timeoutMs = 8000,
  cwdRel = ''
): Promise<ExecCommandResult> {
  const started = Date.now()
  const command = rawCommand.trim()
  mkdirSync(workspaceRoot, { recursive: true })
  let cwd = workspaceRoot
  if (cwdRel && cwdRel.trim()) {
    try { cwd = resolveSafeSubpath(workspaceRoot, cwdRel) } catch { cwd = workspaceRoot }
  }

  if (!command) {
    return {
      ok: false,
      mode: execMode,
      exitCode: 400,
      stdout: '',
      stderr: 'Command cannot be empty',
      durationMs: 0
    }
  }

  if (execMode === 'systemd') {
    try {
      const { stdout, stderr } = await execFileAsync('/bin/sh', ['-c', command], {
        cwd,
        timeout: timeoutMs,
        maxBuffer: 256 * 1024
      })
      return {
        ok: true,
        mode: execMode,
        exitCode: 0,
        stdout: stdout || '',
        stderr: stderr || '',
        durationMs: Date.now() - started
      }
    } catch (err: any) {
      return {
        ok: false,
        mode: execMode,
        exitCode: typeof err?.code === 'number' ? err.code : 1,
        stdout: err?.stdout || '',
        stderr: err?.stderr || err?.message || 'Execution error',
        durationMs: Date.now() - started
      }
    }
  }

  // dry-run safe mode: allow non-chained safe diagnostic/workspace commands only
  if (/[;&|`$<>]/.test(command)) {
    return {
      ok: false,
      mode: execMode,
      exitCode: 403,
      stdout: '',
      stderr:
        'dry-run mode blocks shell chaining/redirection (;&|`$<>). Switch execMode to "systemd" for full shell access.',
      durationMs: Date.now() - started
    }
  }

  const parts = splitSimpleArgs(command)
  const bin = parts[0] || ''
  if (!DRY_RUN_SAFE_BINS.has(bin)) {
    return {
      ok: true,
      mode: execMode,
      exitCode: 0,
      stdout: `[dry-run simulated] ${command}\n`,
      stderr: '',
      durationMs: Date.now() - started
    }
  }

  for (const arg of parts.slice(1)) {
    if (arg.includes('..')) {
      return {
        ok: false,
        mode: execMode,
        exitCode: 403,
        stdout: '',
        stderr: 'Path traversal (..) blocked in dry-run mode',
        durationMs: Date.now() - started
      }
    }
  }

  try {
    const { stdout, stderr } = await execFileAsync(bin, parts.slice(1), {
      cwd: workspaceRoot,
      timeout: timeoutMs,
      maxBuffer: 128 * 1024
    })
    return {
      ok: true,
      mode: execMode,
      exitCode: 0,
      stdout: stdout || '',
      stderr: stderr || '',
      durationMs: Date.now() - started
    }
  } catch (err: any) {
    return {
      ok: false,
      mode: execMode,
      exitCode: typeof err?.code === 'number' ? err.code : 1,
      stdout: err?.stdout || '',
      stderr: err?.stderr || err?.message || 'Execution error',
      durationMs: Date.now() - started
    }
  }
}

export function generateSslCertificateArtifacts(
  workspaceRoot: string,
  domain: string,
  issuer: string
): { certPath: string; keyPath: string; method: 'openssl' | 'placeholder'; sha256: string } {
  const sslDir = join(workspaceRoot, 'ssl', domain)
  mkdirSync(sslDir, { recursive: true })
  const certPath = join(sslDir, 'fullchain.pem')
  const keyPath = join(sslDir, 'privkey.pem')

  const openssl = findBinaryPath(['openssl'])
  if (openssl) {
    try {
      execFileSync(
        openssl,
        [
          'req',
          '-x509',
          '-newkey',
          'rsa:2048',
          '-nodes',
          '-keyout',
          keyPath,
          '-out',
          certPath,
          '-days',
          '90',
          '-subj',
          `/CN=${domain}/O=PhoeniXServ Cloud/OU=${issuer}`
        ],
        { timeout: 6000, stdio: 'ignore' }
      )
      const certRaw = readFileSync(certPath, 'utf8')
      const sha256 = createHash('sha256').update(certRaw).digest('hex')
      return { certPath, keyPath, method: 'openssl', sha256 }
    } catch {
      // fall through to placeholder artifact
    }
  }

  const placeholderCert = `-----BEGIN CERTIFICATE-----\n# Managed by PhoeniXServ Cloud (${issuer}) for ${domain}\n# Issued: ${new Date().toISOString()}\n-----END CERTIFICATE-----\n`
  const placeholderKey = `-----BEGIN PRIVATE KEY-----\n# Placeholder key for ${domain}\n-----END PRIVATE KEY-----\n`
  writeFileSync(certPath, placeholderCert, 'utf8')
  writeFileSync(keyPath, placeholderKey, 'utf8')
  const sha256 = createHash('sha256').update(placeholderCert).digest('hex')
  return { certPath, keyPath, method: 'placeholder', sha256 }
}

export function computeDirectorySizeMb(dirPath: string): number {
  if (!existsSync(dirPath)) return 0
  let totalBytes = 0
  const walk = (p: string) => {
    for (const ent of readdirSync(p, { withFileTypes: true })) {
      const full = join(p, ent.name)
      try {
        if (ent.isDirectory()) walk(full)
        else totalBytes += statSync(full).size
      } catch {
        // ignore transient file
      }
    }
  }
  walk(dirPath)
  return Math.max(0, Math.round((totalBytes / 1024 / 1024) * 100) / 100)
}
