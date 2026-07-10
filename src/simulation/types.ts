export type NodeState = 'idle' | 'seek' | 'replicate' | 'avoid' | 'group' | 'decay'
export type ResourceType = 'normal' | 'dense' | 'unstable' | 'rare'
export type TraitSource = 'native' | 'learned' | 'absorbed' | 'allied' | 'hybrid' | 'corrupted' | 'dormant'
export type MovementStyle = 'rally' | 'efficient' | 'peripheral' | 'signal' | 'raid' | 'quiet' | 'long-range' | 'adaptive'
export type MutationKind =
  | 'spontaneous'
  | 'resource-induced'
  | 'sector-induced'
  | 'leader-induced'
  | 'absorption-induced'
  | 'alliance-induced'
  | 'crisis-induced'
export type TerritoryStructure =
  | 'Signal Anchor'
  | 'Resource Garden'
  | 'Recovery Buffer'
  | 'Nursery Field'
  | 'Watchline'
  | 'Exchange Zone'
  | 'Archive Cache'
  | 'Mutation Site'
export type OccupationStyle = 'settlement' | 'raid' | 'siege' | 'treaty' | 'incursion' | 'assimilation'
export type SystemLoad = 'Low' | 'Medium' | 'High' | 'Overload'
export type SimulationMode = 'dashboard' | 'mini'
export type SeasonId = 'bloom' | 'dry' | 'storm' | 'cold'
export type WildEventKind = 'wild-migration' | 'schism' | 'anomaly-bloom' | 'resource-mutation' | 'leader-frenzy'
export type WorldMood = 'settled' | 'hungry' | 'warring' | 'volatile' | 'scarred' | 'wild'
export type ChronicleTone = 'quiet' | 'growth' | 'crisis' | 'conflict' | 'mutation'
export type CreatureDrive = 'hunger' | 'fear' | 'belonging' | 'curiosity' | 'dominance' | 'rest' | 'spawn' | 'revenge' | 'wanderlust'
export type CreatureRole = 'forager' | 'guard' | 'scout' | 'follower' | 'raider' | 'challenger' | 'elder' | 'exile' | 'carrier' | 'strange'
export type ScentKind = 'food' | 'fear' | 'war' | 'home' | 'ritual'
export type FactionDoctrine = 'leader-loyal' | 'border-guard' | 'hunger-band' | 'wander-cult' | 'splinter-pact' | 'challenger-ring'
export type RitualKind = 'lead-rite' | 'mourning-field' | 'hunger-dance' | 'mutation-vigil' | 'border-oath'
export type EventType =
  | 'resource-surge'
  | 'resource-drought'
  | 'great-famine'
  | 'resource-convergence'
  | 'territory-war'
  | 'territory-expansion'
  | 'wild-migration'
  | 'schism'
  | 'anomaly-bloom'
  | 'resource-mutation'
  | 'leader-frenzy'
  | 'defection-wave'
  | 'cluster-deprecation'
  | 'dominant-cluster'
  | 'recovery-window'
  | 'lead-succession'
  | 'variant-detected'
  | 'assimilation-wave'
  | 'trait-fusion'
  | 'territory-claim'
  | 'territory-contested'
  | 'territory-shift'
  | 'alliance-formed'
  | 'raid-detected'
  | 'absorption-detected'
  | 'ritual-gathering'
  | 'internal-feud'

export type ClimateState = {
  season: SeasonId
  label: string
  phase: number
  startedAtTick: number
  resourceMultiplier: number
  drainMultiplier: number
  mutationPressure: number
}

export type ChronicleEntry = {
  id: string
  at: number
  tick: number
  tone: ChronicleTone
  title: string
  detail: string
  clusterId?: string
  sectorId?: string
}

export type SpeciesMemory = {
  clusterId: string
  code: string
  title: string
  pressure: number
  allegiance: number
  scars: number
  motif: string
  lastUpdatedTick: number
}

export type LeaderSpotlight = {
  clusterId: string
  nodeId: string
  title: string
  score: number
  reason: string
}

export type ChronicleState = {
  climate: ClimateState
  mood: WorldMood
  entries: ChronicleEntry[]
  speciesMemories: SpeciesMemory[]
  leaderSpotlights: LeaderSpotlight[]
  lastSeason: SeasonId
  lastUpdatedTick: number
}

export type NodeGene = {
  speed: number
  vision: number
  efficiency: number
  replication: number
  resilience: number
  volatility: number
  cohesion: number
  aggression: number
  curiosity: number
  lifespan: number
}

export type SimulationNode = {
  id: string
  clusterId: string
  color: string
  x: number
  y: number
  vx: number
  vy: number
  energy: number
  age: number
  generation: number
  state: NodeState
  gene: NodeGene
  parentIds: string[]
  childIds: string[]
  isVariant: boolean
  variantProfile?: MutationProfile
  leadership: number
  influenceRadius: number
  lastSpawnTick: number
  lastEventAt?: number
}

export type SpeciesTraitState = {
  id: string
  label: string
  level: number
  xp: number
  stability: number
  source: TraitSource
  lineage: string[]
  contamination: number
  dormant: boolean
}

export type MutationProfile = {
  id: string
  kind: MutationKind
  label: string
  traitIds: string[]
  intensity: number
  assimilationRate: number
}

export type VariantLineage = {
  id: string
  mutationId: string
  label: string
  bornAt: number
  population: number
  traitIds: string[]
  leadNodeId?: string
}

export type ClusterRelation = {
  clusterId: string
  affinity: number
  trust: number
  pressure: number
  pact?: 'resource-sharing' | 'buffer-zone' | 'recovery-pact'
}

export type LeadNodeProfile = {
  nodeId: string
  score: number
  since: number
  reason: string
}

export type Cluster = {
  id: string
  code: string
  color: string
  speciesId: string
  profileName: string
  bornAt: number
  deprecatedAt?: number
  population: number
  peakPopulation: number
  averageGene: NodeGene
  traitStates: SpeciesTraitState[]
  leadNodeId?: string
  leadProfile?: LeadNodeProfile
  variantLineages: VariantLineage[]
  relations: ClusterRelation[]
  speciesMomentum: number
  territoryIds: string[]
  behaviorTags: string[]
  behaviorStats: Record<string, number>
  dominantSectors: string[]
  ancestorClusterId?: string
  history: string[]
}

export type Resource = {
  id: string
  x: number
  y: number
  amount: number
  type: ResourceType
  decayRate: number
  signalRadius: number
  nutrition: number
  volatilityRisk: number
  affinityTags: string[]
}

export type Sector = {
  id: string
  name: string
  x: number
  y: number
  width: number
  height: number
  nodeDensity: number
  resourceDensity: number
  stability: number
  anomalyRisk: number
  territoryId?: string
  resourceClimate: ResourceType
  preferredResourceTypes: ResourceType[]
  ambientRisk: number
}

export type Territory = {
  id: string
  ownerClusterId: string
  sectorId: string
  influence: number
  level: number
  stability: number
  prosperity: number
  resourceBias: ResourceType[]
  defense: number
  contestedBy: string[]
  structures: TerritoryStructure[]
  claimPressure: Record<string, number>
  occupationStyle: OccupationStyle
  lastShiftTick?: number
}

export type InteractionOutcome = {
  type: 'raid' | 'absorption' | 'alliance' | 'avoidance' | 'occupation-pressure'
  sourceClusterId: string
  targetClusterId: string
  sectorId: string
  intensity: number
  traitIds: string[]
}

export type NodeBehaviorState = {
  nodeId: string
  drive: CreatureDrive
  driveIntensity: number
  role: CreatureRole
  bondNodeId?: string
  factionId?: string
  targetSectorId?: string
  targetClusterId?: string
  lastUpdatedTick: number
}

export type ClusterMemory = {
  clusterId: string
  sectorAffinities: Record<string, number>
  sectorFears: Record<string, number>
  grudges: Record<string, number>
  sanctuaries: Record<string, number>
  lastUpdatedTick: number
}

export type ScentTrail = {
  id: string
  kind: ScentKind
  sectorId: string
  clusterId?: string
  targetClusterId?: string
  strength: number
  expiresAtTick: number
}

export type Faction = {
  id: string
  clusterId: string
  leaderNodeId: string
  doctrine: FactionDoctrine
  memberNodeIds: string[]
  pressure: number
  loyalty: number
  createdAtTick: number
}

export type RitualSite = {
  id: string
  kind: RitualKind
  sectorId: string
  clusterId: string
  strength: number
  expiresAtTick: number
  leadNodeId?: string
}

export type CreatureBehaviorState = {
  nodeStates: Record<string, NodeBehaviorState>
  memories: Record<string, ClusterMemory>
  scentTrails: ScentTrail[]
  factions: Faction[]
  ritualSites: RitualSite[]
  lastUpdatedTick: number
}

export type Metrics = {
  nodeCount: number
  clusterCount: number
  resourceTotal: number
  stability: number
  resourcePressure: number
  terminationRate: number
  replicationRate: number
  dominance: number
  load: SystemLoad
}

export type ActivityLogEntry = {
  id: string
  at: number
  type: EventType | 'system'
  message: string
}

export type DailySummary = {
  id: string
  createdAt: number
  peakNodes: number
  activeClusters: number
  averageStability: number
  majorEvents: number
  longestActiveNode?: string
  quietChampion?: string
}

export type Records = {
  longestActiveNode?: { nodeId: string; age: number }
  quietChampion?: { clusterCode: string; cycles: number }
  mostResilientCluster?: { clusterCode: string; recoveries: number }
  dailySummaries: DailySummary[]
}

export type SimulationSettings = {
  mode: SimulationMode
  isNoiseReduced: boolean
  maxNodes: number
  maxResources: number
}

export type SimulationClock = {
  startedAt: number
  elapsedMs: number
  cycle: number
  lastEventAt: number
  lastEventCheckAt: number
}

export type EcologyState = {
  famineUntilTick: number
  warUntilTick: number
  expansionUntilTick: number
  expansionClusterId?: string
  expansionSectorId?: string
  wildUntilTick: number
  wildKind?: WildEventKind
  wildClusterId?: string
  wildSectorId?: string
  wildTargetClusterId?: string
  resourceConcentrationSectorId?: string
  concentrationUntilTick: number
  lastCollapseTick?: number
  lastDefectionTick?: number
  lastExpansionTick?: number
  lastWildTick?: number
}

export type WorldState = {
  schemaVersion: number
  seed: string
  tickCount: number
  nodes: SimulationNode[]
  clusters: Cluster[]
  resources: Resource[]
  sectors: Sector[]
  territories: Territory[]
  ecology: EcologyState
  chronicle: ChronicleState
  creature: CreatureBehaviorState
  logs: ActivityLogEntry[]
  metrics: Metrics
  records: Records
  settings: SimulationSettings
  clock: SimulationClock
}

export type SimulationAction =
  | { type: 'allocate-resource'; sectorId?: string }
  | { type: 'reduce-noise' }
  | { type: 'archive-snapshot' }

export const emptyMetrics: Metrics = {
  nodeCount: 0,
  clusterCount: 0,
  resourceTotal: 0,
  stability: 100,
  resourcePressure: 0,
  terminationRate: 0,
  replicationRate: 0,
  dominance: 0,
  load: 'Low',
}
