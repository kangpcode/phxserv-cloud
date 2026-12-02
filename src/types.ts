export type UserRole = 'admin' | 'client'

export interface CloudUser {
  id: string
  username: string
  email: string
  passwordHash: string
  role: UserRole
  tenantId?: string
  active: boolean
  createdAt: string
}

export interface PortalIntegrationConfig {
  apiUrl: string
  apiKey: string
  nodeUuid: string
  licenseCode: string
  lastSyncAt?: string
  lastHeartbeatAt?: string
  entitlement: {
    valid: boolean
    plan: 'community' | 'pro' | 'enterprise'
    maxTenants: number
    maxDomains: number
    proPluginsEnabled: boolean
    whmcsBillingEnabled: boolean
    expiresAt?: string
  }
}

export interface ManagedServiceItem {
  id: string
  app: string
  displayName: string
  category: 'webserver' | 'runtime' | 'database' | 'cache' | 'tool'
  installedVersion: string
  availableVersions: Array<{ version: string; mVersion: string; url: string }>
  port: number
  status: 'running' | 'stopped' | 'restarting'
  autoStart: boolean
  memoryMb: number
  pid?: number
  binaryPath?: string
  detectedVersion?: string
  systemdUnit?: string
  latestAvailableVersion?: string
  updateAvailable?: boolean
  updatedAt: string
}

export interface WebsiteSite {
  id: string
  tenantId: string
  domain: string
  aliases: string[]
  webServer: 'nginx' | 'caddy' | 'apache'
  phpVersion: string
  runtimeType: 'php' | 'node' | 'python' | 'static' | 'proxy'
  proxyTarget?: string
  docRoot: string
  sslEnabled: boolean
  forceHttps: boolean
  sslIssuer?: 'letsencrypt' | 'phoenixserv-ca' | 'custom'
  sslExpiresAt?: string
  status: 'active' | 'suspended'
  createdAt: string
  updatedAt: string
}

export interface DatabaseItem {
  id: string
  tenantId: string
  engine: 'mysql' | 'mariadb' | 'postgresql' | 'redis' | 'mongodb'
  name: string
  username: string
  passwordMasked: string
  host: string
  port: number
  sizeMb: number
  status: 'active' | 'suspended'
  createdAt: string
}

export interface FtpAccount {
  id: string
  tenantId: string
  username: string
  passwordHash: string
  homeDir: string
  quotaMb: number
  status: 'active' | 'suspended'
  createdAt: string
}

export interface CronJobItem {
  id: string
  tenantId: string
  name: string
  schedule: string
  command: string
  enabled: boolean
  lastRunAt?: string
  lastStatus?: 'ok' | 'error'
  lastOutput?: string
  createdAt: string
}

export interface FirewallRule {
  id: string
  port: string
  protocol: 'tcp' | 'udp' | 'both'
  action: 'allow' | 'deny'
  source: string
  comment: string
  enabled: boolean
  createdAt: string
}

export interface HostingPlan {
  id: string
  name: string
  slug: string
  priceMonthly: number
  currency: string
  diskQuotaMb: number
  bandwidthGb: number
  maxSites: number
  maxDatabases: number
  maxFtp: number
  allowSsl: boolean
  allowCron: boolean
  active: boolean
}

export interface TenantClient {
  id: string
  name: string
  email: string
  company?: string
  planId: string
  userId: string
  status: 'active' | 'suspended' | 'pending' | 'terminated'
  diskUsedMb: number
  bandwidthUsedGb: number
  createdAt: string
  updatedAt: string
}

export interface HostingOrder {
  id: string
  tenantId: string
  planId: string
  domain: string
  billingCycle: 'monthly' | 'yearly'
  amount: number
  currency: string
  status: 'pending' | 'active' | 'cancelled'
  invoiceId: string
  createdAt: string
}

export interface InvoiceItem {
  id: string
  number: string
  tenantId: string
  orderId?: string
  description: string
  amount: number
  tax: number
  total: number
  currency: string
  status: 'unpaid' | 'paid' | 'overdue' | 'cancelled'
  dueDate: string
  paidAt?: string
  paymentMethod?: string
  createdAt: string
}

export interface SupportTicket {
  id: string
  tenantId: string
  subject: string
  department: 'Technical' | 'Billing' | 'Sales'
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'answered' | 'closed'
  messages: Array<{
    sender: string
    role: UserRole
    body: string
    createdAt: string
  }>
  createdAt: string
  updatedAt: string
}

export interface InstalledCloudPlugin {
  id: string
  slug: string
  name: string
  category: string
  version: string
  tier: 'free' | 'pro' | 'enterprise'
  description: string
  installed: boolean
  enabled: boolean
  config: Record<string, unknown>
  installedAt?: string
}

export interface DnsRecord {
  id: string
  type: 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT' | 'NS' | 'SRV'
  name: string
  value: string
  ttl: number
  priority?: number
}

export interface DnsZone {
  id: string
  tenantId: string
  domain: string
  nameservers: string[]
  records: DnsRecord[]
  createdAt: string
  updatedAt: string
}

export interface EmailAccount {
  id: string
  tenantId: string
  domain: string
  address: string
  passwordHash: string
  quotaMb: number
  forwardTo?: string
  status: 'active' | 'suspended'
  createdAt: string
}

export interface ContainerItem {
  id: string
  name: string
  image: string
  ports: string
  status: 'running' | 'exited' | 'paused'
  runtime: 'docker' | 'sandbox'
  createdAt: string
}

export interface BackupSnapshot {
  id: string
  scope: 'full' | 'site' | 'database'
  targetId?: string
  label: string
  fileName?: string
  sha256?: string
  sizeKb: number
  status: 'completed'
  createdAt: string
}

export interface CloudAuditLog {
  id: string
  actor: string
  role: UserRole
  action: string
  target?: string
  createdAt: string
}

export interface CloudState {
  version: number
  panelSettings: {
    panelName: string
    hostname: string
    panelVersion: string
    execMode: 'dry-run' | 'systemd'
    defaultWebServer: 'nginx' | 'caddy' | 'apache'
    defaultPhpVersion: string
    wafEnabled: boolean
    fail2banEnabled: boolean
    autoSyncCatalog?: boolean
    autoAddNewVersions?: boolean
    latestPanelVersion?: string
    panelUpdateAvailable?: boolean
    panelUpdateUrl?: string
    lastAutoCheckAt?: string
  }
  portal: PortalIntegrationConfig
  users: CloudUser[]
  services: ManagedServiceItem[]
  sites: WebsiteSite[]
  databases: DatabaseItem[]
  ftpAccounts: FtpAccount[]
  cronJobs: CronJobItem[]
  firewallRules: FirewallRule[]
  dnsZones: DnsZone[]
  emailAccounts: EmailAccount[]
  containers: ContainerItem[]
  plans: HostingPlan[]
  tenants: TenantClient[]
  orders: HostingOrder[]
  invoices: InvoiceItem[]
  tickets: SupportTicket[]
  plugins: InstalledCloudPlugin[]
  backups: BackupSnapshot[]
  auditLogs: CloudAuditLog[]
}

export interface CloudEnv {
  PORT?: string
  HOST?: string
  CLOUD_ADMIN_USER?: string
  CLOUD_ADMIN_PASS?: string
  CLOUD_SESSION_SECRET?: string
  CLOUD_EXEC_MODE?: string
  CLOUD_WORKSPACE_ROOT?: string
  CLOUD_DATA_FILE?: string
  PHOENIXSERV_API_URL?: string
  PHOENIXSERV_API_KEY?: string
  CLOUD_LICENSE_KEY?: string
  CLOUD_NODE_UUID?: string
}

export interface CloudRequestContext {
  request: Request
  url: URL
  pathname: string
  session: { userId: string; username: string; role: UserRole; tenantId?: string } | null
  state: CloudState
  save: () => Promise<void>
  env: CloudEnv
  workspaceRoot: string
  audit: (action: string, target?: string) => void
}

export type CloudRouteHandler = (ctx: CloudRequestContext) => Promise<Response | null>

export interface CloudModule {
  readonly id: string
  readonly name: string
  readonly version: string
  readonly description: string
  handle: CloudRouteHandler
}
