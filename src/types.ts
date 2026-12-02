export type UserRole = 'admin' | 'reseller' | 'client'
export type PanelMode = 'individual' | 'business'

export interface CloudUser {
  id: string
  username: string
  email: string
  passwordHash: string
  role: UserRole
  tenantId?: string
  resellerId?: string
  fullName?: string
  company?: string
  active: boolean
  createdAt: string
}

export interface ResellerProfile {
  id: string
  userId: string
  name: string
  email: string
  company?: string
  brandName: string
  supportEmail?: string
  nameservers: string[]
  maxClients: number
  maxSites: number
  maxDiskMb: number
  maxBandwidthGb: number
  commissionPct: number
  walletBalance: number
  status: 'active' | 'suspended'
  createdAt: string
  updatedAt: string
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
  resellerId?: string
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
  resellerId?: string
  name: string
  email: string
  company?: string
  planId: string
  userId: string
  status: 'active' | 'suspended' | 'pending' | 'terminated'
  diskUsedMb: number
  bandwidthUsedGb: number
  walletBalance?: number
  createdAt: string
  updatedAt: string
}

export interface PromoCode {
  id: string
  code: string
  discountPct: number
  maxUses: number
  usedCount: number
  active: boolean
  expiresAt?: string
  createdAt: string
}

export interface KbArticle {
  id: string
  title: string
  category: string
  summary: string
  content: string
  published: boolean
  updatedAt: string
}

export interface AnnouncementItem {
  id: string
  title: string
  level: 'info' | 'warn' | 'maintenance'
  body: string
  published: boolean
  createdAt: string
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
  latestVersion?: string
  updateAvailable?: boolean
  tier: 'free' | 'pro' | 'enterprise'
  description: string
  author?: string
  source?: 'builtin' | 'portal' | 'custom'
  downloadUrl?: string
  checksumSha256?: string
  artifactPath?: string
  lastSyncedAt?: string
  lastExecutedAt?: string
  lastExecutionSummary?: string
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
    panelMode: PanelMode
    setupCompleted: boolean
    allowClientRegistration?: boolean
    execMode: 'dry-run' | 'systemd'
    defaultWebServer: 'nginx' | 'caddy' | 'apache'
    defaultPhpVersion: string
    wafEnabled: boolean
    fail2banEnabled: boolean
    autoSyncCatalog?: boolean
    autoAddNewVersions?: boolean
    autoUpdatePlugins?: boolean
    resellerDefaultCommissionPct?: number
    latestPanelVersion?: string
    panelUpdateAvailable?: boolean
    panelUpdateUrl?: string
    lastAutoCheckAt?: string
  }
  portal: PortalIntegrationConfig
  users: CloudUser[]
  resellers: ResellerProfile[]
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
  promoCodes: PromoCode[]
  kbArticles: KbArticle[]
  announcements: AnnouncementItem[]
  plugins: InstalledCloudPlugin[]
  backups: BackupSnapshot[]
  auditLogs: CloudAuditLog[]
}

export interface CloudEnv {
  PORT?: string
  HOST?: string
  CLOUD_MODE?: string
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
  session: { userId: string; username: string; role: UserRole; tenantId?: string; resellerId?: string } | null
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
