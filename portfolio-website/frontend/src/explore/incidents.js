export const INCIDENT_SCENARIOS = [
  {
    id: 'aks-oom',
    title: 'ALERT: prod-aks-ingress CrashLoopBackOff (Exit Code 137)',
    service: 'aks-ingress-ctrl · eastasia',
    symptom: 'Pod restarting every 45s while node CPU stays below 35%.',
    hint: 'Run "kubectl describe pod" to inspect termination reason, then "resolve" or "rollback".',
    diagnosticOutput: [
      'Name:         aks-ingress-ctrl-7d9c4b',
      'Status:       CrashLoopBackOff',
      'Last State:   Terminated · Reason: OOMKilled · Exit Code: 137',
      'Limits:       memory=256Mi (Usage spiked to 264Mi during burst)',
      'Fix ready:    run "resolve" or "rollback" to apply 512Mi limit + HPA.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Memory limit raised to 512Mi, readiness probe stabilized (2/2 Ready).',
  },
  {
    id: 'tf-drift',
    title: 'ALERT: keyvault-prod firewall drifted outside Terraform',
    service: 'infra/main.tf · Azure Key Vault',
    symptom: 'Manual portal ACL edit caused nightly pipeline plan drift.',
    hint: 'Run "terraform plan -refresh-only" to inspect state diff, then "resolve" or "terraform apply".',
    diagnosticOutput: [
      'Refreshing Terraform state prior to plan...',
      '~ resource "azurerm_key_vault" "prod" {',
      '  ~ network_acls.ip_rules = ["203.0.113.4"] -> (manual edit detected)',
      '  }',
      'Fix ready: run "resolve" or "rollback" to reconcile state safely.',
    ],
    resolvedMessage: 'INCIDENT RESOLVED: Terraform state reconciled cleanly via import + zero resource replacement.',
  },
]

export function getIncidentScenario(id = 'aks-oom') {
  return INCIDENT_SCENARIOS.find((item) => item.id === id) || INCIDENT_SCENARIOS[0]
}

export function runIncidentCommand(rawCommand, scenarioId = 'aks-oom') {
  const scenario = getIncidentScenario(scenarioId)
  const normalized = String(rawCommand || '').trim().toLowerCase()

  if (normalized === 'resolve' || normalized === 'rollback' || normalized === 'mitigate') {
    return {
      resolved: true,
      lines: [scenario.resolvedMessage, 'Post-mortem logged cleanly in Activity Monitor.'],
    }
  }

  if (
    normalized.startsWith('kubectl describe')
    || normalized === 'describe'
    || normalized.startsWith('terraform plan')
    || normalized === 'logs'
  ) {
    return {
      resolved: false,
      lines: scenario.diagnosticOutput,
    }
  }

  return null
}
