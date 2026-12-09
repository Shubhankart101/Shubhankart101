import { explainLines, postmortemLines, runbookLines } from './incidentLessons.js'

export const INCIDENT_SCENARIOS = [
  {
    id: 'aks-oom',
    title: 'ALERT [SEV-1]: prod-aks-ingress CrashLoopBackOff (Exit Code 137)',
    shortLabel: 'AKS OOM (137)',
    severity: 'SEV-1',
    service: 'aks-ingress-ctrl · eastasia',
    symptom: 'Ingress pods restarting every 45s while node CPU remains under 35%.',
    hint: 'Run "kubectl describe pod", then "rollback" or "resolve" to raise memory bounds.',
    metrics: 'MEM 264Mi/256Mi (103%) · CPU 34% · 5xx Rate 14.2%',
    diagnosticOutput: [
      'Name:         aks-ingress-ctrl-7d9c4b',
      'Status:       CrashLoopBackOff (Restarts: 14 in 12m)',
      'Last State:   Terminated · Reason: OOMKilled · Exit Code: 137',
      'Limits:       memory=256Mi (spiked to 264Mi on TLS handshake burst)',
      'Action ready: run "rollback" or "resolve" -> patch limit=512Mi + HPA.',
    ],
    drainOutput: [
      'Draining unhealthy pod aks-ingress-ctrl-7d9c4b from endpoints...',
      'Routing active connections to standby ingress replicas (eastasia-b).',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Memory limit raised to 512Mi + HPA active (2/2 Ready, 0% 5xx).',
  },
  {
    id: 'tf-drift',
    title: 'ALERT [SEV-2]: keyvault-prod firewall drifted outside Terraform',
    shortLabel: 'Terraform Drift',
    severity: 'SEV-2',
    service: 'infra/main.tf · Azure Key Vault',
    symptom: 'Manual Azure Portal ACL edit bypassed CI and blocked function Managed Identity.',
    hint: 'Run "terraform plan -refresh-only", then "resolve" to import/reconcile cleanly.',
    metrics: 'Plan Diff: ~1 resource · Secret Reads: 403 Forbidden · Latency: N/A',
    diagnosticOutput: [
      'Refreshing Terraform state prior to plan...',
      '~ resource "azurerm_key_vault" "prod" {',
      '  ~ network_acls.ip_rules = ["203.0.113.4"] # manual Portal edit',
      '  }',
      'Action ready: run "terraform apply" or "resolve" -> sync state without destroy.',
    ],
    drainOutput: [
      'Locking Terraform state lease in blob backend (tfstate-prod)...',
      'Validating Managed Identity subnet rules before reconciliation.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Terraform state reconciled in-place with zero resource replacement.',
  },
  {
    id: 'cert-expiry',
    title: 'ALERT [SEV-1]: API Gateway TLS Cert Expired (HTTP 526)',
    shortLabel: 'TLS Cert Expired',
    severity: 'SEV-1',
    service: 'cert-manager / Azure Front Door',
    symptom: 'Clients failing TLS handshake; automated ACME DNS-01 challenge silently timed out.',
    hint: 'Inspect cert status, trigger "failover" or "resolve" to force renewal & rotate secret.',
    metrics: 'TLS Valid: EXPIRED (-2h) · Handshake Errors: 100% · Edge PoP: Global',
    diagnosticOutput: [
      'Certificate:  api.shubhankar-platform.example',
      'Condition:    Ready=False (Reason: Failed · ACME TXT record timeout)',
      'Secret:       tls-prod-keyvault stalled on serial 0x4A92',
      'Action ready: run "failover" or "resolve" -> reissue + hot-reload edge cert.',
    ],
    drainOutput: [
      'Switching edge origin health route to backup Cloudflare/Azure fallback cert...',
      'Clearing stale DNS TXT records in Zone PrivateDNS.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: ACME cert renewed (valid +90d) and hot-reloaded across edge nodes.',
  },
  {
    id: 'dns-split',
    title: 'ALERT [SEV-2]: Private DNS Split-Horizon Loop (NXDOMAIN / SERVFAIL)',
    shortLabel: 'CoreDNS Loop',
    severity: 'SEV-2',
    service: 'CoreDNS · privatelink.postgres.database.azure.com',
    symptom: 'Workers resolving public DB IP intermittently and timing out on VNet firewall.',
    hint: 'Run "inspect", test upstream forwarder, then "resolve" to pin Private DNS link.',
    metrics: 'DNS SERVFAIL: 18/s · Conntrack: 82% · DB Dial Timeout: 5000ms',
    diagnosticOutput: [
      'CoreDNS plugin.forward: loop detected forwarding 168.63.129.16 -> 127.0.0.1',
      'nslookup db-prod: alternate responses (public CNAME vs 10.24.4.12)',
      'Private DNS Zone link missing on subnet aks-workers-02.',
      'Action ready: run "resolve" or "rollback" -> restore 168.63.129.16 link + flush cache.',
    ],
    drainOutput: [
      'Flushing CoreDNS node-local cache across 6 AKS worker nodes...',
      'Temporarily pinning db-prod host alias while VNet link propagates.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Virtual Network Link restored and CoreDNS forward loop eliminated.',
  },
  {
    id: 'db-deadlock',
    title: 'ALERT [SEV-1]: Postgres Connection Pool Exhaustion & Row Lock Storm',
    shortLabel: 'PG Pool Storm',
    severity: 'SEV-1',
    service: 'PgBouncer + Django/FastAPI API Pods',
    symptom: 'API p99 jumped to 8.4s; workers throwing QueuePool Timeout after schema backfill.',
    hint: 'Inspect pg_stat_activity, run "drain" or "rollback" to cancel blocking PID.',
    metrics: 'Active Conns: 200/200 (100%) · Waiting Queries: 94 · API p99: 8420ms',
    diagnosticOutput: [
      'pg_stat_activity: PID 4412 holding AccessExclusiveLock for 310s',
      'Blocked PIDs: 78 waiting on ALTER TABLE projects_metric',
      'PgBouncer client wait queue: 142 pending requests',
      'Action ready: run "drain" / "rollback" / "resolve" -> cancel blocker & drain pool.',
    ],
    drainOutput: [
      'Issuing pg_cancel_backend(4412) cleanly...',
      'Reclaiming idle transactions in PgBouncer pool (freeing 168 slots).',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Blocking migration cancelled cleanly; PgBouncer active connections dropped to 14%.',
  },
  {
    id: 'rag-loop',
    title: 'ALERT [SEV-2]: Agentic RAG Recursion Guard & Stale Retrieval Regression',
    shortLabel: 'RAG Loop Guard',
    severity: 'SEV-2',
    service: 'BoundedGraphRunner + FastMCP Server',
    symptom: 'Multi-agent supervisor hitting max_steps=12 with groundedness score dropping to 0.51.',
    hint: 'Inspect trace delta, run "rollback" to pin last verified prompt/index snapshot.',
    metrics: 'Recursion Trips: 24/min · Grounded Score: 0.51 (Gate 0.80) · MCP Timeouts: 9%',
    diagnosticOutput: [
      'LangGraph trace node: retriever.top_k returned empty citation list (k=0)',
      'FastMCP stdio tool retry loop triggered 6x without backoff',
      'CI Eval Gate flagged prompt bundle v2.4.1 below threshold.',
      'Action ready: run "rollback" or "resolve" -> revert index v2.4.0 & enforce k>=3.',
    ],
    drainOutput: [
      'Halting runaway graph threads via BoundedGraphRunner circuit breaker...',
      'Shifting agent alias traffic back to verified baseline bundle v2.4.0.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Reverted to eval-verified RAG index v2.4.0; groundedness restored to 0.94.',
  },
  {
    id: 'kv-secret-401',
    title: 'ALERT [SEV-1]: Function App Key Vault Managed Identity 401 Mismatch',
    shortLabel: 'KV MSI 401',
    severity: 'SEV-1',
    service: 'Azure Function App + Key Vault RBAC',
    symptom: 'Staging-to-prod slot swap changed principalId; secret references failing HTTP 401.',
    hint: 'Inspect slot identity OID, run "drain" to shift traffic to slot-a, then "resolve" to bind RBAC.',
    metrics: 'Vault Auth 401s: 100% on slot-b · Request Errors: 42/s · SLA Burn: Critical',
    diagnosticOutput: [
      'az functionapp identity show: prod OID 8c2f... != KeyVaultSecretsUser role OID 4a19...',
      'Deployment slot swap created unmapped SystemAssigned identity.',
      'Action ready: run "drain" or "resolve" -> assign Key Vault Secrets User RBAC + reload app.',
    ],
    drainOutput: [
      'Routing 100% traffic back to warm healthy slot-a...',
      'Validating Key Vault firewall VNet service endpoint.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: RBAC KeyVaultSecretsUser bound to slot OID and MSI token cache refreshed.',
  },
  {
    id: 'acr-pull-err',
    title: 'ALERT [SEV-2]: AKS ImagePullBackOff from Private ACR Quarantine',
    shortLabel: 'ACR Pull 403',
    severity: 'SEV-2',
    service: 'Azure Container Registry + AKS Kubelet',
    symptom: 'Rolling deployment stuck at 0/6 ready with ErrImagePull (403 Forbidden / unsigned tag).',
    hint: 'Run "inspect" on pod events, check ACR webhook quarantine, then "rollback" or "resolve".',
    metrics: 'Pending Pods: 6/6 · Image Pull Fail: 100% · Canary Rollout: Stalled',
    diagnosticOutput: [
      'Warning Failed (kubelet): rpc error code = Unknown desc = 403 Denied from acrprod.azurecr.io',
      'Notation/Trivy gate: image sha256:9f4e quarantined (CVE-HIGH unpatched base layer).',
      'Action ready: run "rollback" or "resolve" -> pin signed digest + AcrPull MI check.',
    ],
    drainOutput: [
      'Pausing Argo/Flux progressive delivery rollout...',
      'Keeping v1.18.2 verified pods active while scanning signed digest.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Promoted signed patched digest (0 Critical/High CVEs); 6/6 pods Running.',
  },
  {
    id: 'redis-eviction',
    title: 'ALERT [SEV-1]: Azure Cache for Redis Eviction Storm & Auth Stampede',
    shortLabel: 'Redis Storm',
    severity: 'SEV-1',
    service: 'Redis Session Store · auth-gateway',
    symptom: 'Evicted keys hitting 12k/s; downstream token issuer saturated by cache-miss stampede.',
    hint: 'Inspect Redis INFO memory, enable "drain" / circuit breaker, then "resolve" with jitter + shard.',
    metrics: 'Used Mem: 100% · Hit Ratio: 31% (down from 98%) · Auth Latency: 4.9s',
    diagnosticOutput: [
      'INFO memory: used_memory_human=13.00G (maxmemory=13.00G, allkeys-lru evicting active sessions)',
      'Bigkey detector: unbounded analytics:blob key consuming 6.4GB.',
      'Action ready: run "drain" or "resolve" -> UNLINK orphan key + enable request coalescing.',
    ],
    drainOutput: [
      'Activating singleflight request coalescing & negative cache TTL (15s)...',
      'Throttling non-critical analytics writes on Redis shard-0.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Orphan keys UNLINKed non-blocking; cache hit ratio recovered to 98.4%.',
  },
  {
    id: 'gh-oidc-fail',
    title: 'ALERT [SEV-2]: GitHub Actions OIDC Federated Subject Mismatch (AADSTS700213)',
    shortLabel: 'OIDC Token Err',
    severity: 'SEV-2',
    service: 'GitHub Actions -> Entra ID Workload Identity',
    symptom: 'Production release workflow blocked at azure/login@v2 after environment protection rule update.',
    hint: 'Inspect JWT sub claim delta, run "resolve" to align Entra Federated Identity subject.',
    metrics: 'Deploy Status: Blocked · OIDC Exchange: AADSTS700213 · Queue Depth: 4 releases',
    diagnosticOutput: [
      'Error: AADSTS700213: No matching federated identity record found for presented assertion.',
      'Token sub: repo:Shubhankart101/repo:environment:production',
      'Entra FIC expected: repo:Shubhankart101/repo:ref:refs/heads/main',
      'Action ready: run "resolve" -> update Entra FIC subject to environment:production.',
    ],
    drainOutput: [
      'Locking release queue order so hotfixes promote cleanly once OIDC mints...',
      'Validating short-lived token audience api://AzureADTokenExchange.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Entra Workload Identity subject aligned to environment:production; deploy green.',
  },
]

export function getIncidentScenario(id = 'aks-oom') {
  return INCIDENT_SCENARIOS.find((item) => item.id === id) || INCIDENT_SCENARIOS[0]
}

export function getNextIncidentScenarioId(currentId = 'aks-oom') {
  const idx = INCIDENT_SCENARIOS.findIndex((item) => item.id === currentId)
  return INCIDENT_SCENARIOS[(idx + 1) % INCIDENT_SCENARIOS.length].id
}

export function getIncidentActionOutput(actionName, scenarioId = 'aks-oom') {
  const scenario = getIncidentScenario(scenarioId)
  const key = String(actionName || '').trim().toLowerCase()
  if (key === 'inspect' || key === 'describe' || key === 'logs' || key === 'diagnose') {
    return { resolved: false, lines: [...scenario.diagnosticOutput, '', 'Learn: "explain" says why this happens, "runbook" shows the steps.'] }
  }
  if (key === 'metrics' || key === 'top' || key === 'verify') {
    return { resolved: false, lines: [`TELEMETRY [${scenario.severity}] ${scenario.service}:`, scenario.metrics] }
  }
  if (key === 'drain' || key === 'failover' || key === 'isolate') {
    return { resolved: false, lines: [...scenario.drainOutput, '', 'Traffic is safe for now. The fault is still there: run "resolve" to fix the cause.'] }
  }
  if (key === 'explain' || key === 'learn' || key === 'why') {
    return { resolved: false, lines: explainLines(scenario) }
  }
  if (key === 'runbook' || key === 'steps' || key === 'howto') {
    return { resolved: false, lines: runbookLines(scenario) }
  }
  if (key === 'postmortem' || key === 'review' || key === 'lessons') {
    return { resolved: false, lines: postmortemLines(scenario) }
  }
  if (key === 'resolve' || key === 'rollback' || key === 'mitigate' || key === 'hotfix' || key === 'fix') {
    return {
      resolved: true,
      lines: [scenario.resolvedMessage, '', ...postmortemLines(scenario)],
    }
  }
  return null
}

const ACTION_VERBS = ['explain', 'learn', 'why', 'runbook', 'steps', 'howto', 'postmortem', 'review', 'lessons']
export const INCIDENT_LEARN_VERBS = ACTION_VERBS

export function runIncidentCommand(rawCommand, scenarioId = 'aks-oom') {
  const normalized = String(rawCommand || '').trim().toLowerCase()

  if (ACTION_VERBS.includes(normalized)) {
    return getIncidentActionOutput(normalized, scenarioId)
  }

  if (['resolve', 'rollback', 'mitigate', 'hotfix', 'fix'].includes(normalized) || normalized === 'terraform apply') {
    return getIncidentActionOutput('resolve', scenarioId)
  }
  if (normalized === 'drain' || normalized === 'failover' || normalized === 'isolate') {
    return getIncidentActionOutput(normalized, scenarioId)
  }
  if (normalized === 'metrics' || normalized === 'top' || normalized === 'verify') {
    return getIncidentActionOutput('metrics', scenarioId)
  }
  if (
    normalized.startsWith('kubectl describe')
    || normalized === 'describe'
    || normalized === 'inspect'
    || normalized === 'diagnose'
    || normalized.startsWith('terraform plan')
    || normalized.startsWith('az ')
    || normalized === 'logs'
  ) {
    return getIncidentActionOutput('inspect', scenarioId)
  }

  return null
}
