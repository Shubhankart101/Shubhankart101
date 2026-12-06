export const about = {
  name: 'Shubhankar Thapliyal',
  role: 'Microsoft Certified Forward Deployed Engineer · Azure DevOps & Technical Lead',
  location: 'New Delhi, India',
  email: 'shubhankar.thapliyal@gmail.com',
  linkedin: 'https://www.linkedin.com/in/shubhankarthapliyal',
  github: 'https://github.com/Shubhankart101',
  bio: 'One of Wipro\'s first Microsoft Certified Forward Deployed Engineers (Microsoft Certified FDE Program) and 5-year Microsoft Certified Trainer. Eight years building cloud platforms, pipelines, and Agentic AI automation that hold up in production.',
}

export const career = [
  { year: '2025', org: 'Wipro', role: 'Technical Lead · Microsoft Certified FDE', detail: 'One of Wipro\'s first Microsoft Certified Forward Deployed Engineers; enterprise Ansible roles, Terraform (35% faster provisioning), GitLab CI/CD & GenAI automation.' },
  { year: '2021', org: 'AAPC', role: 'DevOps Engineer', detail: 'Azure DevOps and GitHub Actions pipelines, Terraform, Kubernetes and cloud automation.' },
  { year: '2018', org: 'Mindtree', role: 'Engineer', detail: 'ITIL cloud operations, ASI Data Bridge and Data Lab, Python/Shell automation, SQL and MongoDB.' },
  { year: '2017', org: 'UPES', role: 'B.Tech, Electronics', detail: 'Plus an M.A. in Political Science (IGNOU, 2025) and an Airtel 3G UMTS / IDS internship.' },
]

export const certifications = [
  { tier: 'Forward Deployed · Wipro Pioneer', name: 'Microsoft Certified Forward Deployed Engineer', valid: 'Completed Microsoft Certified FDE Program', cat: 'expert' },
  { tier: 'Expert / Architect', name: 'Microsoft Certified: DevOps Engineer Expert', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Expert / Architect', name: 'Microsoft Certified: Azure Solutions Architect Expert', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Expert / Architect', name: 'Microsoft Certified: Agentic AI Business Solutions Architect', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: Azure Administrator Associate', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: Azure AI Apps & Agents Developer', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: MLOps Engineer Associate', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'GH-300 · Copilot & IaC', name: 'Microsoft Certified: GitHub Copilot (GH-300)', valid: 'Valid Aug 2028', cat: 'copilot' },
  { tier: 'Copilot & IaC', name: 'HashiCorp Certified: Terraform Associate (003)', valid: 'Valid through 2028', cat: 'copilot' },
  { tier: 'Fundamentals', name: 'Microsoft Certified: Azure, Data, AI, Power Platform & SCI (5)', valid: 'Verified Credentials', cat: 'fund' },
  { tier: 'Foundational', name: 'Python For Everybody · GSM & Telecommunications / Communications (3)', valid: 'Core Foundations', cat: 'fund' },
]

export const skillChips = [
  'Azure', 'AWS', 'Terraform', 'Ansible', 'Docker', 'Kubernetes',
  'Python', 'LangGraph', 'MCP', 'Django', 'FastAPI', '.NET',
  'Bash', 'PowerShell', 'GitLab CI/CD',
]

export const runbooks = [
  {
    id: 'drift',
    label: 'Terraform Drift Recovery',
    steps: [
      'Inspect delta cleanly using refresh-only plan before touching production state.',
      'Reconcile manual portal edits via import blocks or state mv without recreating infra.',
      'Automate scheduled drift checks and RBAC guardrails in CI.',
    ],
    cmd: 'terraform plan -refresh-only -out=drift.tfplan',
  },
  {
    id: 'oom',
    label: 'AKS Exit Code 137 (OOMKill)',
    steps: [
      'Verify container termination reason (OOMKilled) via pod describe rather than CPU metrics.',
      'Decouple startup and readiness probes from liveness probes during warmups.',
      'Tune worker memory bounds and configure HPA triggers cleanly.',
    ],
    cmd: 'kubectl get events --sort-by=.lastTimestamp -A | grep OOMKilling',
  },
  {
    id: 'rag',
    label: 'Agentic RAG & MCP Timeout',
    steps: [
      'Enforce bounded recursion budgets and tool execution timeouts inside LangGraph.',
      'Separate isolated thread memory from per-query retrieved Top-K evidence.',
      'Gate prompt and retrieval accuracy regressions inside CI.',
    ],
    cmd: 'gh repo clone Shubhankart101/production-rag-qa',
  },
]

export const stages = [
  {
    label: 'Plan',
    title: 'Start with the outcome.',
    detail: 'Translate the customer problem into a small, measurable change before choosing the tooling.',
  },
  {
    label: 'Code',
    title: 'Make the change legible.',
    detail: 'Keep application and infrastructure changes reviewable, versioned, and easy to hand over.',
  },
  {
    label: 'Build',
    title: 'Repeat the reliable path.',
    detail: 'Turn successful local steps into consistent, automated builds that teams can trust.',
  },
  {
    label: 'Test',
    title: 'Find the edge before launch.',
    detail: 'Validate behavior, security, and failure handling before a release reaches a customer environment.',
  },
  {
    label: 'Release',
    title: 'Ship a known artifact.',
    detail: 'Promote a verified version with traceable approvals, clear ownership, and a recovery plan.',
  },
  {
    label: 'Deploy',
    title: 'Bring it into the field.',
    detail: 'Work with customer and operations teams to fit the rollout to real constraints and production needs.',
  },
  {
    label: 'Operate',
    title: 'Stay close after launch.',
    detail: 'Use live signals, runbooks, and direct feedback to keep the service understandable and dependable.',
  },
  {
    label: 'Improve',
    title: 'Close the loop.',
    detail: 'Feed lessons from production back into the platform, the pipeline, and the next customer outcome.',
  },
]

const flagshipStudies = {
  DevTrack: {
    problem: 'Engineering teams needed issue tracking tightly coupled with repeatable CI/CD and cloud infrastructure.',
    architecture: 'Django REST API backed by automated GitHub Actions pipelines and Terraform-provisioned Azure environments.',
    outcome: 'Unified issue workflow, schema checks, and reproducible cloud delivery in a single reference blueprint.',
  },
  'production-rag-qa': {
    problem: 'Enterprise document Q&A assistants often leak unauthorized context or regress silently across prompt changes.',
    architecture: 'Permission-filtered retrieval over Azure infrastructure managed via Terraform, paired with CI/CD evaluation gates.',
    outcome: 'Predictable tenant isolation, repeatable IaC provisioning, and automated quality checks before release.',
  },
  BoundedParallelReviewRunner: {
    problem: 'Unbounded concurrent agent fan-outs spike latency, risk rate limits, and scramble output order.',
    architecture: 'AsyncIO task coordinator in LangGraph with strict semaphore bounds, per-branch timeouts, and ordered aggregation.',
    outcome: 'Deterministic result ordering with isolated failure domains across slow external tool calls.',
  },
  DatadagLogTraceAgent: {
    problem: 'On-call engineers lose time correlating noisy logs and trace spans manually during active incidents.',
    architecture: 'TypeScript diagnostic agent normalizing trace hierarchies and log anomalies into actionable triage summaries.',
    outcome: 'Faster root-cause narrowing during operational incidents without modifying core service code.',
  },
  WEB_API_L1: {
    problem: 'Concurrent marketplace bidding requires atomic wallet reservations and guaranteed settlement at expiry.',
    architecture: 'ASP.NET Core (.NET 8) Clean Architecture with EF Core, JWT auth, wallet balance locking, and Swagger OpenAPI.',
    outcome: 'Safe race-free bidding transactions and automated expiry settlement backed by layered integration tests.',
  },
}

export function buildCaseStudy(project) {
  if (!project) return null
  if (flagshipStudies[project.slug]) return flagshipStudies[project.slug]
  const tools = (project.stack || []).slice(0, 3).join(', ') || project.category
  return {
    problem: project.summary || `Address ${project.category?.toLowerCase() || 'engineering'} delivery workflows reliably.`,
    architecture: `Built around ${tools} with versioned configuration, focused module boundaries, and automated validation.`,
    outcome: project.description || `${project.title} packages repeatable ${project.category?.toLowerCase() || 'engineering'} patterns for team reuse.`,
  }
}

export const staticPortfolioUrl = 'https://shubhankart101.github.io/Shubhankart101/'
