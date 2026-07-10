import {
  INITIAL_NODE_COUNT,
  INITIAL_RESOURCE_COUNT,
  MAX_NODES,
  MAX_RESOURCES,
  PAIR_SPAWN_COOLDOWN_TICKS,
  SECTOR_COLUMNS,
  SECTOR_ROWS,
  STORAGE_SCHEMA_VERSION,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants'
import { createInitialChronicle } from './chronicle'
import { createInitialCreatureBehavior } from './creatureBehavior'
import { climateForSector, enrichResource, spawnResourceForSector } from './resourceEcology'
import { nextInt, nextRange, pick, type Rng } from './rng'
import { createNativeTrait, SPECIES_PROFILES, type SpeciesProfile } from './species'
import type { Cluster, NodeGene, Resource, ResourceType, Sector, SimulationNode, WorldState } from './types'
import { emptyMetrics } from './types'

const RESOURCE_TYPES: ResourceType[] = ['normal', 'normal', 'dense', 'unstable', 'rare']

export function buildInitialWorld(seed: string, rng: Rng): WorldState {
  const sectors = buildSectors()
  const clusters = buildClusters(rng)
  const nodes = buildNodes(clusters, rng)
  const resources = buildResources(rng, INITIAL_RESOURCE_COUNT, sectors)
  const now = Date.now()

  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    seed,
    tickCount: 0,
    nodes,
    clusters,
    resources,
    sectors,
    territories: [],
    ecology: { famineUntilTick: 0, warUntilTick: 0, expansionUntilTick: 0, wildUntilTick: 0, concentrationUntilTick: 0, lastDefectionTick: 0, lastExpansionTick: 0, lastWildTick: 0 },
    chronicle: createInitialChronicle(),
    creature: createInitialCreatureBehavior(),
    logs: [systemLog(now, 'Boot phase initialized.')],
    metrics: emptyMetrics,
    records: { dailySummaries: [] },
    settings: { mode: 'dashboard', isNoiseReduced: false, maxNodes: MAX_NODES, maxResources: MAX_RESOURCES },
    clock: { startedAt: now, elapsedMs: 0, cycle: 0, lastEventAt: now, lastEventCheckAt: 0 },
  }
}

export function buildResources(rng: Rng, count: number, sectorOrSectors?: Sector | Sector[]) {
  return Array.from({ length: count }, (_, index) => {
    const sector = Array.isArray(sectorOrSectors) ? pick(sectorOrSectors, rng) : sectorOrSectors
    return sector ? spawnResourceForSector(sector, rng, `R-${Date.now()}-${index}`) : buildResource(`R-${Date.now()}-${index}`, rng)
  })
}

export function buildResource(id: string, rng: Rng, sector?: Sector): Resource {
  const type = pick(RESOURCE_TYPES, rng)
  const area = sector ?? { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }

  return enrichResource({
    id,
    type,
    x: nextRange(rng, area.x, area.x + area.width),
    y: nextRange(rng, area.y, area.y + area.height),
    amount: type === 'dense' ? nextRange(rng, 22, 38) : nextRange(rng, 10, 24),
    decayRate: type === 'unstable' ? 0.012 : 0.004,
    signalRadius: 0,
    nutrition: 0,
    volatilityRisk: 0,
    affinityTags: [],
  })
}

export function buildSectors(): Sector[] {
  const width = WORLD_WIDTH / SECTOR_COLUMNS
  const height = WORLD_HEIGHT / SECTOR_ROWS
  return Array.from({ length: SECTOR_COLUMNS * SECTOR_ROWS }, (_, index) => {
    const col = index % SECTOR_COLUMNS
    const row = Math.floor(index / SECTOR_COLUMNS)
    return createSector(index, col, row, width, height)
  })
}

export function baselineGene(): NodeGene {
  return {
    speed: 0.6,
    vision: 54,
    efficiency: 0.68,
    replication: 0.5,
    resilience: 0.5,
    volatility: 0.3,
    cohesion: 0.4,
    aggression: 0.25,
    curiosity: 0.58,
    lifespan: 26_000,
  }
}

export function createChild(parent: SimulationNode, rng: Rng, id: string): SimulationNode {
  return {
    ...parent,
    id,
    x: parent.x + nextRange(rng, -5, 5),
    y: parent.y + nextRange(rng, -5, 5),
    energy: 46,
    age: 0,
    generation: parent.generation + 1,
    state: 'replicate',
    gene: mutateGene(parent.gene, rng, parent.gene.volatility * 0.15),
    parentIds: [parent.id],
    childIds: [],
    lastSpawnTick: -PAIR_SPAWN_COOLDOWN_TICKS,
  }
}

export function mutateGene(gene: NodeGene, rng: Rng, amount: number): NodeGene {
  return {
    speed: vary(gene.speed, rng, amount, 0.24, 1.35),
    vision: vary(gene.vision, rng, amount, 22, 96),
    efficiency: vary(gene.efficiency, rng, amount, 0.3, 0.96),
    replication: vary(gene.replication, rng, amount, 0.08, 0.94),
    resilience: vary(gene.resilience, rng, amount, 0.08, 0.94),
    volatility: vary(gene.volatility, rng, amount, 0.04, 0.9),
    cohesion: vary(gene.cohesion, rng, amount, 0.05, 0.92),
    aggression: vary(gene.aggression, rng, amount, 0.02, 0.82),
    curiosity: vary(gene.curiosity, rng, amount, 0.12, 0.95),
    lifespan: vary(gene.lifespan, rng, amount, 12_000, 44_000),
  }
}

function buildClusters(rng: Rng): Cluster[] {
  return SPECIES_PROFILES.map((profile, index) => createCluster(index, profile, mutateGene(profile.baseGene, rng, 0.05)))
}

function buildNodes(clusters: Cluster[], rng: Rng): SimulationNode[] {
  return Array.from({ length: INITIAL_NODE_COUNT }, (_, index) => {
    const cluster = clusters[index % clusters.length]
    return createNode(`N-${index + 1}`, cluster, rng, 1)
  })
}

function createCluster(index: number, profile: SpeciesProfile, gene: NodeGene): Cluster {
  return {
    id: `C-${index + 1}`,
    code: profile.code,
    color: profile.color,
    speciesId: profile.id,
    profileName: profile.name,
    bornAt: Date.now(),
    population: 0,
    peakPopulation: 0,
    averageGene: gene,
    traitStates: profile.nativeTraits.map((trait) => createNativeTrait(trait)),
    variantLineages: [],
    relations: [],
    speciesMomentum: 0,
    territoryIds: [],
    behaviorTags: profile.behaviorTags,
    behaviorStats: {},
    dominantSectors: [],
    history: [],
  }
}

function createNode(id: string, cluster: Cluster, rng: Rng, generation: number): SimulationNode {
  return {
    id,
    clusterId: cluster.id,
    color: cluster.color,
    x: nextRange(rng, 20, WORLD_WIDTH - 20),
    y: nextRange(rng, 20, WORLD_HEIGHT - 20),
    vx: nextRange(rng, -0.4, 0.4),
    vy: nextRange(rng, -0.4, 0.4),
    energy: nextRange(rng, 44, 84),
    age: nextInt(rng, 0, 2_000),
    generation,
    state: 'idle',
    gene: mutateGene(cluster.averageGene, rng, 0.12),
    parentIds: [],
    childIds: [],
    isVariant: false,
    leadership: nextRange(rng, 0.08, 0.28),
    influenceRadius: 24,
    lastSpawnTick: -PAIR_SPAWN_COOLDOWN_TICKS,
  }
}

function createSector(index: number, col: number, row: number, width: number, height: number): Sector {
  const climate = climateForSector(index)
  return {
    id: `S-${index + 1}`,
    name: `Sector ${String(index + 1).padStart(3, '0')}`,
    x: col * width,
    y: row * height,
    width,
    height,
    nodeDensity: 0,
    resourceDensity: 0,
    stability: 100,
    anomalyRisk: 0,
    resourceClimate: climate.climate,
    preferredResourceTypes: climate.preferred,
    ambientRisk: climate.risk,
  }
}

function vary(value: number, rng: Rng, amount: number, min: number, max: number) {
  const delta = nextRange(rng, -amount, amount)
  return Math.min(max, Math.max(min, value + value * delta))
}

function systemLog(at: number, message: string) {
  return { id: `L-${at}`, at, type: 'system' as const, message }
}
