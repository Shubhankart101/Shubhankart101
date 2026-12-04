// The "Featured Repositories" list from the profile README. The desk shows only these.
export const FEATURED_REPOS = [
  'AccountCare',
  'BoundedGraphRunner-TraceExtractor',
  'BoundedParallelReviewRunner',
  'CollabDocs',
  'CompactLongConversationState',
  'ConditionalResearchGraph',
  'DevTrack',
  'DiscoverAndUseLocalMCP',
  'DynamicClaimsTriageSupervisor',
  'EventHub',
  'ExposeThreeMCPPrimitives',
  'IsolatedThreadMemory',
  'FlightPriceMonitorAlertSystem',
  'India-s-Journey',
  'LaunchCrew',
  'LLM-PoweredFileSystemAssistant',
  'LocalTop-KRetriever',
  'MeetGuard',
  'NovaNotebook',
  'production-rag-qa',
  'RetrievalAsAToolLoop',
  'SafeLocalToolDispatcher',
  'SharedStateReleaseCrew',
  'SpecialistReviewer',
  'SubLedger',
  'TeamBoard',
  'WEB_API_L1',
  'WEB_API_L2',
  'WEB_API_L3',
]

const featured = new Set(FEATURED_REPOS.map((name) => name.toLowerCase()))

export const isFeatured = (name = '') => featured.has(name.toLowerCase())
