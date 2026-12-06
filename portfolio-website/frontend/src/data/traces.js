export function getProjectTrace(project) {
  if (!project) return null
  const hay = `${project.slug || ''} ${project.title || ''} ${project.category || ''} ${(project.stack || []).join(' ')} ${project.summary || ''}`.toLowerCase()

  if (hay.includes('mcp') || hay.includes('dispatcher') || hay.includes('filesystem')) {
    return {
      kindLabel: 'MCP STDIO PROTOCOL TRACE',
      nodes: [
        {
          step: 1,
          node: 'jsonrpc.initialize',
          status: 'ok',
          detail: `Negotiated MCP capabilities for ${project.title}`,
          delta: { protocolVersion: '2025-03-26', transport: 'stdio', client: 'agent-runtime' },
        },
        {
          step: 2,
          node: 'tools/list',
          status: 'ok',
          detail: 'Registered bounded read/inspect schema definitions',
          delta: { toolsDiscovered: 3, schemaValidated: true, allowlistEnforced: true },
        },
        {
          step: 3,
          node: 'policy.guardrail',
          status: 'ok',
          detail: 'Checked path sandbox & rate limit budget before dispatch',
          delta: { pathCheck: 'passed', timeoutMs: 2500, dryRun: false },
        },
        {
          step: 4,
          node: 'tools/call.result',
          status: 'ok',
          detail: 'Returned structured JSON payload & trace correlation ID',
          delta: { exitCode: 0, latencyMs: 42, structuredOutput: true },
        },
      ],
    }
  }

  if (
    hay.includes('rag')
    || hay.includes('langgraph')
    || hay.includes('graph')
    || hay.includes('agent')
    || hay.includes('memory')
    || hay.includes('crew')
    || hay.includes('retriever')
    || hay.includes('triage')
  ) {
    return {
      kindLabel: 'LANGGRAPH EXECUTION TRACE',
      nodes: [
        {
          step: 1,
          node: 'router.classify',
          status: 'ok',
          detail: `Routed incoming query into ${project.title} state machine`,
          delta: { maxSteps: 6, currentStep: 1, intent: 'technical_qa' },
        },
        {
          step: 2,
          node: 'retriever.top_k',
          status: 'ok',
          detail: 'Fetched grounded context chunks with score threshold >= 0.72',
          delta: { chunksRetrieved: 4, threadIsolated: true, cacheHit: false },
        },
        {
          step: 3,
          node: 'eval.critique_gate',
          status: 'ok',
          detail: 'Verified citation coverage & bounded loop guard',
          delta: { groundedScore: 0.94, citationsValid: true, retryCount: 0 },
        },
        {
          step: 4,
          node: 'synthesizer.emit',
          status: 'ok',
          detail: 'Emitted trace-logged final response with sources',
          delta: { status: 'completed', tokensSavedPct: 31, p95Ms: 380 },
        },
      ],
    }
  }

  return {
    kindLabel: 'SERVICE & PIPELINE TRACE',
    nodes: [
      {
        step: 1,
        node: 'ingress.validate',
        status: 'ok',
        detail: `Validated payload & auth context for ${project.title}`,
        delta: { schema: 'valid', authMode: 'token', region: 'eastasia' },
      },
      {
        step: 2,
        node: 'domain.execute',
        status: 'ok',
        detail: `Executed core ${(project.stack || [project.category])[0] || 'platform'} workflow`,
        delta: { category: project.category || 'Platform', idempotent: true, retries: 0 },
      },
      {
        step: 3,
        node: 'store.persist',
        status: 'ok',
        detail: 'Committed state transition with connection pooling & telemetry',
        delta: { dbLatencyMs: 14, poolHealthy: true },
      },
      {
        step: 4,
        node: 'ci.ready_probe',
        status: 'ok',
        detail: 'Health probe & automated verification gates passed',
        delta: { httpStatus: 200, deploymentReady: true },
      },
    ],
  }
}
