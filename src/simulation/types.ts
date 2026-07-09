export type NodeState = 'idle' | 'seek' | 'replicate' | 'avoid' | 'group' | 'decay'
export type ResourceType = 'normal' | 'dense' | 'unstable' | 'rare'
export type ClusterTrait = 'Stable' | 'Volatile' | 'Efficient' | 'Quiet'
export type SystemLoad = 'Low' | 'Medium' | 'High' | 'Overload'
export type SimulationMode = 'dashboard' | 'mini'
export type EventType =
  | 'resource-surge'
  | 'resource-drought'
  | 'cluster-deprecation'
  | 'dominant-cluster'
  | 'recovery-window'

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
  lastEventAt?: number
}

export type Cluster = {
  id: string
  code: string
  color: string
  bornAt: number
  deprecatedAt?: number
  population: number
  peakPopulation: number
  averageGene: NodeGene
  traits: ClusterTrait[]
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

export type WorldState = {
  schemaVersion: number
  seed: string
  tickCount: number
  nodes: SimulationNode[]
  clusters: Cluster[]
  resources: Resource[]
  sectors: Sector[]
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
