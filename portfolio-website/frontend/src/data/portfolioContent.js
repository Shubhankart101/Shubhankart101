export const about = {
  name: 'Shubhankar Thapliyal',
  role: 'Technical Lead · Microsoft Certified Forward Deployed Engineer',
  location: 'New Delhi, India',
  availability: 'Open to Cloud / DevOps Engineer roles · India, Remote · 90-day notice period',
  phone: '+91 9760624933',
  email: 'shubhankar.thapliyal@gmail.com',
  linkedin: 'https://www.linkedin.com/in/shubhankarthapliyal',
  github: 'https://github.com/Shubhankart101',
  bio: 'DevOps Engineer & Technical Lead with 8+ years of experience designing, automating and operating cloud-agnostic platforms across Azure and AWS, and one of Wipro\'s first Microsoft Certified Forward Deployed Engineers. Builds CI/CD pipelines (Azure DevOps, GitHub, GitLab), infrastructure as code with Terraform and Ansible (35% faster deployments) and GenAI-assisted Ansible automation (60% less manual scripting). Runs workloads on Docker and Kubernetes with Azure Monitor, Application Insights and CloudWatch observability, automates with Bash, PowerShell and Python, and serves as an L3 escalation point (25% faster incident resolution). Holds 18 credentials across Azure, HashiCorp, GitHub Copilot and AI engineering, with delivery experience in banking, investment management and Microsoft\'s own engineering operations.',
  languages: ['English', 'Hindi'],
  hobbies: ['Reading Technical Books', 'Horology', 'Motorcycle Restoration'],
  highlights: [
    { label: 'Experience', value: '8+ yrs' },
    { label: 'Deployments', value: '35% faster' },
    { label: 'Incidents', value: '25% faster' },
    { label: 'GenAI Scripting', value: '60% less scripting' },
    { label: 'Credentials', value: '18 credentials' },
  ],
}

export const career = [
  {
    year: '2025',
    period: 'AUG 2025 - PRESENT',
    org: 'Wipro',
    role: 'Technical Lead · Microsoft Certified Forward Deployed Engineer',
    detail: 'Completed the Microsoft Certified Forward Deployed Engineering Program as part of Wipro\'s first cohort, embedding with enterprise teams to turn requirements into working automation. Engineers enterprise Ansible shared roles across AWS and Azure for provisioning, patching and configuration, manages Terraform infrastructure as code (35% faster deployments), and optimises GitLab CI/CD pipelines. Enhanced the GenAI-powered Ansible Generator (60% less manual scripting) and acts as the L3 escalation point for production incidents, cutting resolution time by 25%.',
    metrics: ['Microsoft Certified FDE', '35% faster deploys', '25% faster L3'],
  },
  {
    year: '2021',
    period: 'MAY 2021 - AUG 2025',
    org: 'AAPC',
    role: 'DevOps Engineer',
    detail: 'Owned the delivery path from commit to production: designed CI/CD pipelines in Azure DevOps and GitHub, automated provisioning with Terraform and configuration with Ansible across Azure and AWS, and deployed Docker and Kubernetes clusters. Wrote Bash and PowerShell automation, administered Linux hosts, virtualisation platforms and databases, and put proactive monitoring and load balancing in place so problems surfaced before users noticed them.',
    metrics: ['Azure DevOps & GitHub', 'Terraform & Ansible', 'Docker & Kubernetes'],
  },
  {
    year: '2018',
    period: 'APR 2018 - MAY 2021',
    org: 'Mindtree Limited',
    role: 'Engineer',
    detail: 'Ran ITIL incident, change and service management across Azure and AWS, and strengthened Azure DevOps engineering operations for the ASI Azure projects (Data Bridge, Data Lab and FMC, covering 24+ applications) and the 24x7 MS VSO operations desk. Built Python and Shell automation to remove repetitive operational work and managed SQL and MongoDB data integration.',
    metrics: ['ASI Data Bridge / Lab / FMC', 'MS VSO 24x7 Ops', 'Python, SQL & MongoDB'],
  },
  {
    year: '2017',
    period: 'EDUCATION & INTERNSHIP',
    org: 'IGNOU · UPES · Airtel',
    role: 'M.A Political Science (2025) · B.Tech Electronics (2017) · Airtel GSM Intern',
    detail: 'M.A | Political Science (IGNOU Delhi, 2025 · 61%); B.Tech / B.E. | Electronics (UPES Dehradun, 2017); CBSE XII & X (82%, 2013 & 2011); Airtel 3-month GSM and Communication Internship (Vikaspuri MSC New Delhi & UP East Lucknow — 3G UMTS FDD KPIs & IDS classifiers).',
    metrics: ['M.A. 61% · B.Tech', 'Airtel 3G UMTS / IDS', '18 credentials'],
  },
]

export const education = [
  { degree: 'M.A | Political Science', school: 'Indira Gandhi National Open University (IGNOU), Delhi', year: '2025', score: 'Marks - 61%' },
  { degree: 'B.Tech / B.E. | Electronics', school: 'University of Petroleum and Energy Studies (UPES), Dehradun', year: '2017', score: 'Pass' },
  { degree: '12th', school: 'CBSE, English', year: '2013', score: 'Marks - 82%' },
  { degree: '10th', school: 'CBSE, English', year: '2011', score: 'Marks - 82%' },
]

export const internship = {
  title: 'GSM and Communication - Airtel',
  duration: '3 Months · Vikaspuri MSC, New Delhi & UP East, Lucknow',
  summary: 'Analysed 3G UMTS FDD radio KPIs (throughput, BBH, NBH, Ec/Io ratio, RSCP and RSSI) to understand network quality, evaluated data-mining classifiers on complete and selective attribute sets for an Intrusion Detection System dataset, and supported day-to-day Airtel MSC network operations.',
}

export const enterpriseCaseStudies = [
  {
    id: 'usbank-gen',
    tabLabel: 'Ansible Generator · US Bank (18m)',
    title: 'Ansible Playbook Generator | US Bank',
    duration: '18 Months',
    summary: 'Led development of an AI-powered Ansible Playbook Generator built with Python, LangGraph, Node.js and generative AI. Plain-language requirements are translated into validated playbooks, delivered through GitLab CI/CD pipelines under enterprise security controls, which cut manual scripting and improved first-time deployment accuracy.',
    metrics: ['60% less manual scripting', '+45% deployment accuracy', '35% faster delivery'],
    repos: ['AnsibleForDevOpsRepoForNotes'],
  },
  {
    id: 'usbank-roles',
    tabLabel: 'Ansible Automation · US Bank (20m)',
    title: 'Ansible Automation Team | US Bank',
    duration: '20 Months',
    summary: 'Directed enterprise automation standardisation through a centralised Ansible shared-role repository covering provisioning, patching, configuration management and deployment, integrated into GitLab CI/CD pipelines so teams reuse tested roles instead of writing one-off scripts.',
    metrics: ['-40% manual effort', '35% faster deployments', 'Shared-role repository'],
    repos: ['GitlabForDevOpsRepoForNotes', 'TerraformRepoForNotes'],
  },
  {
    id: 'bfsi-data',
    tabLabel: 'Financial Data Transmission (24m)',
    title: 'Novel Approaches for Data Transmission in Financial Institutions',
    duration: '24 Months',
    summary: 'Designed and proposed a scalable, cloud-native framework for moving financial data between institutions, using Apache Airflow and Azure Data Factory for automated ingestion, transformation, schema validation, orchestration and monitoring, so that data arrives complete, correctly shaped and observable.',
    metrics: ['Apache Airflow', 'Azure Data Factory', 'Schema validation'],
    repos: ['Airflow-RD01', 'SubLedger'],
  },
  {
    id: 'aberdeen',
    tabLabel: 'ASI-CSP / Data Bridge (23m)',
    title: 'ASI-CSP Azure T&M / ASI Data Bridge T&M / Azure Data Lab Support FMC | Aberdeen Standard Investments',
    duration: '23 Months',
    summary: 'Delivered cloud operations and Central Services Platform support for an investment-management client, managing Azure services, Microsoft SQL Server environments and Azure DevOps processes, and running health assessments across 24+ applications to find and mitigate risk early.',
    metrics: ['24+ app health assessments', 'Azure & MS SQL Server', 'Proactive risk mitigation'],
    repos: ['DevTrack'],
  },
  {
    id: 'azdo-java-py',
    tabLabel: 'Azure DevOps Java/Python (2m)',
    title: 'Implementing DevOps Pipelines on Azure DevOps for Java and Python Repositories',
    duration: '2 Months',
    summary: 'Built end-to-end CI/CD pipelines in Azure DevOps using Azure Repos, Classic Release Pipelines and YAML, deploying Java and Python applications to Azure App Services with deployment slots for safer releases, on both hosted and self-hosted agent pools.',
    metrics: ['Azure Repos & YAML', 'App Services & slots', 'Agent pools'],
    repos: ['DevTrack', 'WEB_API_L3'],
  },
  {
    id: 'jenkins-php',
    tabLabel: 'Jenkins & Docker PHP (1m)',
    title: 'CI/CD Automation for PHP Web Application Using Jenkins and Docker',
    duration: '1 Month',
    summary: 'Automated Jenkins CI/CD triggered by GitHub commits: validation, unit testing, artefact packaging and Cobertura code-coverage reporting, finishing with repeatable Docker container deployments of the PHP web application.',
    metrics: ['Jenkins & GitHub webhooks', 'Cobertura coverage', 'Docker deployment'],
    repos: ['Kubernetes-DockerForDevOpsRepoForNotes'],
  },
  {
    id: 'msvso',
    tabLabel: 'MS VSO Ops · Microsoft (10m)',
    title: 'MS VSO Engineering Operations | Microsoft',
    duration: '10 Months',
    summary: 'Delivered 24x7 operational support for Azure DevOps Services (VSTS/VSO) at Microsoft, leading critical incident bridge calls, root cause analysis (RCA), problem management, stakeholder communications and post-incident reviews that fed fixes back into the service.',
    metrics: ['24x7 VSTS/VSO support', 'Critical incident bridges', 'RCA & post-incident reviews'],
    repos: ['DatadagLogTraceAgent'],
  },
]

export const proofPoints = [
  { caseStudyId: 'usbank-gen', metric: '60% less manual scripting', label: 'Ansible Generator' },
  { caseStudyId: 'usbank-roles', metric: '35% faster deployments', label: 'Ansible shared roles' },
  { caseStudyId: 'aberdeen', metric: '24+ app health assessments', label: 'ASI Data Bridge' },
]

export const certifications = [
  { tier: 'Wipro First Cohort · FDE', name: 'Microsoft Certified Forward Deployed Engineer', valid: 'Microsoft Certified FDE Program', cat: 'expert' },
  { tier: 'GH-300 · Valid Aug 2028', name: 'Microsoft Certified: GitHub Copilot (GH-300)', valid: 'Valid August 2028', cat: 'copilot' },
  { tier: 'IaC Specialist · 2028', name: 'HashiCorp Certified: Terraform Associate (003)', valid: 'Valid 2028', cat: 'copilot' },
  { tier: 'Microsoft Expert · 2028', name: 'Microsoft Certified: DevOps Engineer Expert', valid: '2028', cat: 'expert' },
  { tier: 'Microsoft Expert · 2028', name: 'Microsoft Certified: Azure Solutions Architect Expert', valid: '2028', cat: 'expert' },
  { tier: 'Microsoft Architect · 2028', name: 'Microsoft Certified: Agentic AI Business Solutions Architect', valid: '2028', cat: 'expert' },
  { tier: 'AI-500 · Valid Dec 2027', name: 'Microsoft Certified: Multi-Agent AI Solutions Expert (AI-500)', valid: 'Valid December 2027', cat: 'expert' },
  { tier: 'Microsoft Associate · 2028', name: 'Microsoft Certified: Azure Administrator Associate', valid: '2028', cat: 'expert' },
  { tier: 'Microsoft Associate · 2028', name: 'Microsoft Certified: Azure AI Apps and Agents Developer Associate', valid: '2028', cat: 'expert' },
  { tier: 'Microsoft Associate · 2028', name: 'Microsoft Certified: Machine Learning Operations Engineer Associate', valid: '2028', cat: 'expert' },
  { tier: 'Microsoft Fundamentals', name: 'Microsoft Certified: Azure Fundamentals', valid: 'Verified', cat: 'fund' },
  { tier: 'Microsoft Fundamentals', name: 'Microsoft Certified: Azure Data Fundamentals', valid: 'Verified', cat: 'fund' },
  { tier: 'Microsoft Fundamentals', name: 'Microsoft Certified: Azure AI Fundamentals', valid: 'Verified', cat: 'fund' },
  { tier: 'Microsoft Fundamentals', name: 'Microsoft Certified: Power Platform Fundamentals', valid: 'Verified', cat: 'fund' },
  { tier: 'Microsoft Fundamentals', name: 'Microsoft Certified: Security, Compliance, and Identity Fundamentals', valid: 'Verified', cat: 'fund' },
  { tier: 'Core Programming', name: 'Python For Everybody', valid: 'Verified', cat: 'fund' },
  { tier: 'Telecom Engineering', name: 'GSM and Telecommunications', valid: 'Verified', cat: 'fund' },
  { tier: 'Telecom Engineering', name: 'GSM and Communications', valid: 'Verified', cat: 'fund' },
]

export const skillChips = [
  'Azure DevOps', 'GitHub', 'GitLab', 'Terraform', 'Ansible', 'Docker', 'Kubernetes',
  'AWS', 'Azure', 'CI/CD', 'Bash', 'PowerShell', 'Linux', 'MySQL', 'MongoDB',
  'Python', 'LangGraph', 'Node.js', 'Apache Airflow', 'Jenkins',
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
  'msfde-uc004-healthcare-lab': {
    problem: 'Clinical enterprise teams needed compliant Azure landing zones and AI workflows built during the MSFDE program.',
    architecture: 'Microsoft FDE Healthcare reference repository pairing Azure Terraform IaC, Key Vault isolation, and grounded RAG.',
    outcome: 'Production-ready reference blueprint for regulated Azure & AI customer deployments.',
  },
  'msfde-uc007-fs-lab': {
    problem: 'Financial services organizations required zero-trust Azure governance combined with deterministic Agentic AI pipelines.',
    architecture: 'Microsoft FDE Financial Services blueprint integrating private networking, Terraform policies, and LangGraph.',
    outcome: 'Hardened BFSI cloud reference implementation cutting provisioning friction and audit overhead.',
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
