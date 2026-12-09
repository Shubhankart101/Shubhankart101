// Teaching content for each livesite scenario. Commands are real tools; names of services and resources are fictional.
export const INCIDENT_LESSONS = {
  'aks-oom': {
    concept: 'Kubernetes enforces a container memory limit with cgroups. Go past it and the kernel kills the process (SIGKILL, exit code 137 = 128 + 9). The kubelet restarts it with exponential back-off, which is what CrashLoopBackOff means.',
    rootCause: 'The 256Mi limit was too tight for a burst of TLS handshakes. Memory spiked, the container was OOMKilled, and CPU stayed low, so a CPU-based autoscaler never reacted.',
    signals: [
      'Restart count climbing while node CPU is low',
      'Last State: Terminated, Reason: OOMKilled, Exit Code 137',
      'Memory close to or above the limit in kubectl top',
    ],
    steps: [
      { cmd: 'kubectl get pods -n ingress', why: 'See restart counts and which pods are affected.' },
      { cmd: 'kubectl describe pod <pod>', why: 'Last State and Reason tell you whether it was OOMKilled or an app crash.' },
      { cmd: 'kubectl logs <pod> --previous', why: 'Logs from the crashed container, not the fresh one.' },
      { cmd: 'kubectl top pod -n ingress', why: 'Compare real memory use against the limit.' },
      { cmd: 'kubectl get hpa -n ingress', why: 'Check what the autoscaler actually scales on.' },
    ],
    fix: [
      'kubectl set resources deploy/aks-ingress-ctrl --requests=memory=384Mi --limits=memory=512Mi',
      'Scale on memory as well as CPU (HPA with a memory metric).',
      'kubectl rollout status deploy/aks-ingress-ctrl',
    ],
    prevention: [
      'Size limits from a load test (p95 plus headroom), not a guess.',
      'Alert at 80% of the memory limit, before the kill.',
      'Add a PodDisruptionBudget and at least 2 replicas for ingress.',
    ],
    takeaway: 'Exit 137 with OOMKilled is a memory limit problem. Read describe before changing anything.',
  },
  'tf-drift': {
    concept: 'Terraform compares your code, its state file and the real cloud. Drift is when someone changes the real resource outside Terraform, so the three no longer agree.',
    rootCause: 'A manual Portal edit replaced the Key Vault ip_rules and dropped the Function subnet. The Managed Identity was blocked and secret reads returned 403.',
    signals: [
      '403 Forbidden on secret reads right after a quiet period',
      'terraform plan shows a change nobody wrote',
      'Azure Activity Log shows a write from a human, not the pipeline',
    ],
    steps: [
      { cmd: 'az monitor activity-log list --resource-id <kv-id> --offset 1d', why: 'Find who changed the vault, and when.' },
      { cmd: 'terraform plan -refresh-only', why: 'Shows drift without proposing to change anything.' },
      { cmd: 'terraform plan', why: 'Read the diff. Confirm nothing is marked for destroy.' },
      { cmd: 'terraform state show azurerm_key_vault.prod', why: 'See what Terraform believes the vault looks like.' },
    ],
    fix: [
      'Decide the source of truth. If the edit was needed, add it to the .tf code.',
      'Otherwise run terraform apply so the code overwrites the manual change.',
      'Never apply blind: the plan must show 0 to destroy.',
    ],
    prevention: [
      'Give humans read-only access to production. Only the pipeline writes.',
      'Run a scheduled terraform plan in CI and alert on any diff.',
      'Use Azure Policy to audit or deny out-of-band changes, with a break-glass process.',
    ],
    takeaway: 'Infrastructure as code is only trustworthy if nothing else is allowed to write to the resource.',
  },
  'cert-expiry': {
    concept: 'TLS certificates expire. cert-manager renews them automatically using ACME. With a DNS-01 challenge it proves domain ownership by creating a TXT record, so a DNS failure stops renewal.',
    rootCause: 'The DNS-01 challenge timed out silently, renewal never completed, and nothing alerted until the certificate had been expired for two hours.',
    signals: [
      'Handshake failures for every client at once',
      'Certificate condition Ready=False with a failed ACME order',
      'NotAfter date in the past',
    ],
    steps: [
      { cmd: 'openssl s_client -connect api.example.com:443 -servername api.example.com | openssl x509 -noout -dates', why: 'Confirm what certificate clients really receive.' },
      { cmd: 'kubectl describe certificate api-tls', why: 'Shows the failing condition and the latest order.' },
      { cmd: 'kubectl describe challenge -A', why: 'Shows why the ACME challenge is stuck.' },
      { cmd: 'dig TXT _acme-challenge.api.example.com', why: 'Check whether the validation record exists.' },
    ],
    fix: [
      'Fix the DNS permission or record that blocked the challenge.',
      'cmctl renew api-tls to force a new order.',
      'Verify the new serial and expiry, then reload the edge.',
    ],
    prevention: [
      'Alert when any certificate has fewer than 21 days left.',
      'Alert on failed orders, not only on expiry.',
      'Add a synthetic check that connects over TLS from outside.',
    ],
    takeaway: 'Automation that fails silently is worse than a manual task. Monitor the automation itself.',
  },
  'dns-split': {
    concept: 'Pods resolve names through CoreDNS, which forwards unknown names upstream. Azure Private DNS zones only answer through a VNet link and the Azure resolver at 168.63.129.16. Without that path you get the public answer.',
    rootCause: 'A forward loop in CoreDNS, plus a missing Private DNS VNet link on one subnet, meant some lookups returned the public IP and timed out at the firewall.',
    signals: [
      'Intermittent failures, not total ones',
      'Repeated lookups of the same name give different answers',
      'SERVFAIL spikes and a high conntrack count',
    ],
    steps: [
      { cmd: 'kubectl exec -it dnsutils -- nslookup db-prod.privatelink.postgres.database.azure.com', why: 'Run it several times and compare answers.' },
      { cmd: 'kubectl logs -n kube-system -l k8s-app=kube-dns', why: 'The loop plugin logs when it detects forwarding in a circle.' },
      { cmd: 'kubectl get cm coredns -n kube-system -o yaml', why: 'Check where the forward directive points.' },
      { cmd: 'az network private-dns link vnet list -g rg -z privatelink.postgres.database.azure.com', why: 'Confirm every subnet range has a link.' },
    ],
    fix: [
      'Restore the VNet link for the missing subnet.',
      'Forward to 168.63.129.16, not to a resolver that points back at the node.',
      'kubectl rollout restart deploy/coredns, then flush node-local caches.',
    ],
    prevention: [
      'Create DNS zone links in Terraform so they cannot go missing quietly.',
      'Keep the CoreDNS loop plugin enabled.',
      'Probe the private name from inside the cluster on a schedule.',
    ],
    takeaway: 'Intermittent plus DNS usually means two different answers. Query repeatedly and compare.',
  },
  'db-deadlock': {
    concept: 'PostgreSQL uses locks to keep data consistent. ALTER TABLE takes an ACCESS EXCLUSIVE lock, which blocks every other query on that table, and everything behind it queues. PgBouncer pools connections, so a stuck queue quickly uses up the pool.',
    rootCause: 'A schema backfill held a heavy lock for over 5 minutes. Queries piled up behind it, every pooled connection was waiting, and the API timed out.',
    signals: [
      'p99 latency jumps while CPU on the database looks normal',
      'Pool at 100% with many waiting clients',
      'pg_stat_activity shows many sessions in a lock wait',
    ],
    steps: [
      { cmd: "SELECT pid, state, wait_event_type, now() - xact_start AS age, left(query, 60) FROM pg_stat_activity WHERE state <> 'idle' ORDER BY age DESC;", why: 'Find the oldest transaction.' },
      { cmd: 'SELECT pid, pg_blocking_pids(pid) FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;', why: 'Map who is blocking whom.' },
      { cmd: 'SHOW POOLS;  -- on the PgBouncer admin console', why: 'See clients waiting and servers in use.' },
    ],
    fix: [
      'SELECT pg_cancel_backend(4412); is the gentle option. Use pg_terminate_backend only if it ignores the cancel.',
      'Re-run the migration with SET lock_timeout = \'3s\' and in small batches.',
      'Confirm the pool drains and p99 recovers.',
    ],
    prevention: [
      'Set lock_timeout and statement_timeout for every migration.',
      'Use CREATE INDEX CONCURRENTLY and batched backfills.',
      'Prefer expand and contract: add a column, backfill, switch reads, drop later.',
    ],
    takeaway: 'The queue behind a blocker is the outage. Find the blocker, not the slowest query.',
  },
  'rag-loop': {
    concept: 'An agent graph can loop: a supervisor calls a retriever, then a tool, then the supervisor again. A bounded runner caps the number of steps (max_steps=12). Groundedness measures whether an answer is supported by retrieved sources.',
    rootCause: 'Prompt bundle v2.4.1 shipped even though the eval gate flagged it. The retriever returned no citations (k=0), agents kept retrying, and the MCP tool retried with no back-off.',
    signals: [
      'Recursion limit trips per minute going up',
      'Groundedness score falling below the 0.80 gate',
      'Retrieval returning empty citation lists',
    ],
    steps: [
      { cmd: 'open the trace for a failing run', why: 'Find the node where the loop starts.' },
      { cmd: 'inspect retriever.top_k output', why: 'An empty list explains the retries.' },
      { cmd: 'compare eval scores for v2.4.0 and v2.4.1', why: 'Confirm the regression came from the new bundle.' },
      { cmd: 'check MCP tool retry and timeout metrics', why: 'Tool retries without back-off make loops worse.' },
    ],
    fix: [
      'Point the agent alias back to the last verified bundle, v2.4.0.',
      'Require k >= 3, and answer "I could not find a source" when there are none.',
      'Add exponential back-off with jitter to MCP retries.',
    ],
    prevention: [
      'Make the eval gate a required check so a failing score blocks the release.',
      'Roll out prompt and index changes behind an alias with a canary.',
      'Alert on recursion trips and on groundedness, not only on errors.',
    ],
    takeaway: 'Bound every loop, and gate every prompt or index change the way you gate code.',
  },
  'kv-secret-401': {
    concept: 'A managed identity is the app\'s own Entra identity. Key Vault RBAC grants a role to that identity\'s principal ID. A system-assigned identity belongs to one resource, and each deployment slot has its own.',
    rootCause: 'The slot had a different principal ID that was never given the Key Vault Secrets User role, so Key Vault references failed once traffic moved to it.',
    signals: [
      '100% auth failures from one slot while the other is healthy',
      'Failures began right after a slot swap',
      'Key Vault references show an error in the app configuration',
    ],
    steps: [
      { cmd: 'az functionapp identity show -g rg -n app --slot staging', why: 'Get the slot\'s real principal ID.' },
      { cmd: 'az role assignment list --assignee <principalId> --scope <kv-id>', why: 'Check whether that identity has any role on the vault.' },
      { cmd: 'query Key Vault diagnostic logs for failed requests', why: 'See which identity was denied and why.' },
    ],
    fix: [
      'Move traffic back to the healthy slot first.',
      'az role assignment create --role "Key Vault Secrets User" --assignee <principalId> --scope <kv-id>',
      'Wait for RBAC propagation, then restart the app to refresh references.',
    ],
    prevention: [
      'Use one user-assigned identity shared by all slots.',
      'Create role assignments in Terraform, not by hand.',
      'Smoke-test the staging slot, including secret reads, before swapping.',
    ],
    takeaway: 'Identities are per slot. Test the slot before the swap, not after.',
  },
  'acr-pull-err': {
    concept: 'The kubelet pulls images using an identity that needs the AcrPull role. A failed pull is ErrImagePull, then ImagePullBackOff while it waits. A supply-chain gate can also block images that fail signing or vulnerability checks.',
    rootCause: 'The new image\'s base layer had an unpatched HIGH CVE, so the registry quarantined it. The gate worked as designed, but the pipeline had deployed the unscanned tag.',
    signals: [
      'Pods stuck at 0 ready with ErrImagePull',
      'Pull error says 403 Denied, not "not found"',
      'The identity still pulls older tags fine',
    ],
    steps: [
      { cmd: 'kubectl describe pod <pod>', why: 'The Events section holds the exact pull error.' },
      { cmd: 'az role assignment list --scope <acr-id> --role AcrPull', why: 'Rule out a plain permissions problem.' },
      { cmd: 'trivy image acrprod.azurecr.io/app@sha256:9f4e...', why: 'Confirm the vulnerability that triggered quarantine.' },
      { cmd: 'kubectl rollout status deploy/app', why: 'See how far the rollout got.' },
    ],
    fix: [
      'kubectl rollout undo deploy/app to keep the last good version serving.',
      'Rebuild on a patched base image, scan, then sign the digest with notation.',
      'Deploy by digest so you run exactly what was scanned.',
    ],
    prevention: [
      'Deploy by digest, never by a mutable tag.',
      'Scan in CI before pushing, so quarantine never surprises production.',
      'Refresh base images on a schedule.',
    ],
    takeaway: 'A 403 from the registry can be policy, not permissions. Read the event message.',
  },
  'redis-eviction': {
    concept: 'Redis holds data in memory up to maxmemory. With allkeys-lru it evicts any key to make room, including live sessions. When many keys vanish at once, every request misses the cache together. That is a cache stampede.',
    rootCause: 'An unbounded analytics key grew to 6.4GB. Redis evicted active sessions, every miss went to the token issuer, and the extra load made things worse.',
    signals: [
      'evicted_keys rising and hit ratio dropping',
      'Used memory pinned at maxmemory',
      'Latency rising on whatever sits behind the cache',
    ],
    steps: [
      { cmd: 'redis-cli INFO memory', why: 'Check used memory against maxmemory and the eviction policy.' },
      { cmd: 'redis-cli INFO stats', why: 'evicted_keys and keyspace hits and misses show the damage.' },
      { cmd: 'redis-cli --bigkeys', why: 'Find the key eating the memory.' },
      { cmd: 'redis-cli MEMORY USAGE analytics:blob', why: 'Confirm the size before deleting.' },
    ],
    fix: [
      'redis-cli UNLINK analytics:blob frees it in the background, unlike DEL which can block.',
      'Enable request coalescing so one request refills the cache while others wait.',
      'Add a short negative-cache TTL and jitter on expirations.',
    ],
    prevention: [
      'Keep analytics and sessions on separate instances.',
      'Put a TTL on every key and use a volatile-* policy for caches.',
      'Alert at 80% memory and on any sustained evictions.',
    ],
    takeaway: 'A cache must be safe to lose. Protect the origin so a cold cache is not an outage.',
  },
  'gh-oidc-fail': {
    concept: 'GitHub Actions can sign in to Azure without stored secrets using OIDC. GitHub issues a token whose sub claim describes the run. Entra only accepts it if a federated credential has exactly the same subject string.',
    rootCause: 'Adding an environment protection rule changed the sub claim from a branch form to an environment form. The federated credential still expected the old form, so the match failed.',
    signals: [
      'azure/login fails with AADSTS700213',
      'It started right after changing environments or branch rules',
      'The error text lists the subject that was presented',
    ],
    steps: [
      { cmd: 'read the AADSTS700213 message in the workflow log', why: 'It prints the subject GitHub actually sent.' },
      { cmd: 'az ad app federated-credential list --id <appId>', why: 'List the subjects Entra will accept.' },
      { cmd: 'compare the two strings character by character', why: 'The match is exact, so any difference fails.' },
    ],
    fix: [
      'az ad app federated-credential create with subject repo:<org>/<repo>:environment:production',
      'Re-run the failed workflow.',
      'Keep the old credential only if branch-based jobs still need it.',
    ],
    prevention: [
      'Define one federated credential per environment in Terraform.',
      'Document the sub patterns your workflows produce.',
      'Grant each environment least-privilege roles, and set permissions: id-token: write only where needed.',
    ],
    takeaway: 'Federated trust is an exact string match. Change the claim and you must change the credential.',
  },
}

function wrap(text, width = 82) {
  const words = String(text).split(' ')
  const lines = []
  let line = ''
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line)
      line = word
    } else {
      line = line ? `${line} ${word}` : word
    }
  }
  if (line) lines.push(line)
  return lines
}

const bullets = (items) => items.flatMap((item) => wrap(item, 78).map((l, i) => `${i === 0 ? '  - ' : '    '}${l}`))

export function getIncidentLesson(id) {
  return INCIDENT_LESSONS[id] || null
}

export function explainLines(scenario) {
  const lesson = getIncidentLesson(scenario.id)
  if (!lesson) return []
  return [
    `EXPLAIN: ${scenario.shortLabel}`,
    '',
    'WHAT IS GOING ON',
    ...wrap(lesson.concept).map((l) => `  ${l}`),
    '',
    'WHY IT HAPPENED',
    ...wrap(lesson.rootCause).map((l) => `  ${l}`),
    '',
    'HOW YOU WOULD SPOT IT',
    ...bullets(lesson.signals),
    '',
    'Next: type "runbook" for the step-by-step, or "inspect" to look at the evidence.',
  ]
}

export function runbookLines(scenario) {
  const lesson = getIncidentLesson(scenario.id)
  if (!lesson) return []
  return [
    `RUNBOOK: ${scenario.shortLabel}`,
    '',
    'INVESTIGATE (in this order)',
    ...lesson.steps.flatMap((step, i) => [
      `  ${i + 1}. ${step.cmd}`,
      ...wrap(`why: ${step.why}`, 76).map((l) => `       ${l}`),
    ]),
    '',
    'FIX',
    ...bullets(lesson.fix),
    '',
    'When you are ready, type "resolve" to apply the fix.',
  ]
}

export function postmortemLines(scenario) {
  const lesson = getIncidentLesson(scenario.id)
  if (!lesson) return []
  return [
    `POST-MORTEM: ${scenario.title}`,
    '',
    'IMPACT',
    ...wrap(`${scenario.service}. ${scenario.symptom} ${scenario.metrics}`).map((l) => `  ${l}`),
    '',
    'ROOT CAUSE',
    ...wrap(lesson.rootCause).map((l) => `  ${l}`),
    '',
    'FIX',
    ...bullets(lesson.fix),
    '',
    'HOW TO PREVENT IT',
    ...bullets(lesson.prevention),
    '',
    'KEY TAKEAWAY',
    ...wrap(lesson.takeaway).map((l) => `  ${l}`),
  ]
}
