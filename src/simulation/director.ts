import {
  DEFECTION_COOLDOWN_TICKS,
  EXPANSION_COOLDOWN_TICKS,
  FAMINE_DURATION_TICKS,
  RESOURCE_BATCH_SIZE,
  RESOURCE_CONVERGENCE_DURATION_TICKS,
  WAR_DURATION_TICKS,
  WILD_EVENT_COOLDOWN_TICKS,
} from './constants'
import { applyCreatureEvent, creatureEventMessage, shouldCreatureEvent } from './creatureBehavior'
import { isFamineActive, isResourceConcentrated, isWarActive } from './ecology'
import { buildResources } from './factories'
import { appendBudgetedResources, resourceLimitFor } from './resourceBudget'
import { chance, pick, type Rng } from './rng'
import { applyExpansionCampaign, findExpansionCandidate, isExpansionActive } from './territoryExpansion'
import { applyWildEvent, chooseWildEvent, isWildActive } from './wildEcology'
import type { ActivityLogEntry, EventType, Resource, Sector, SimulationNode, WildEventKind, WorldState } from './types'

type DirectorEvent = {
  type: EventType
  message: string
  sector?: Sector
  clusterId?: string
  targetClusterId?: string
}

export function evaluateDirector(world: WorldState, rng: Rng): DirectorEvent | undefined {
  const deprecated = world.clusters.find((cluster) => cluster.population === 0 && !cluster.deprecatedAt)
  if (deprecated) return deprecationEvent(deprecated.id, deprecated.code)
  if (shouldGreatFamine(world, rng)) return greatFamineEvent(world)
  if (shouldTerritoryWar(world, rng)) return territoryWarEvent(world)
  if (shouldDefectionWave(world, rng)) return defectionEvent(world)
  if (shouldTerritoryExpansion(world, rng)) return expansionEvent(world, rng)
  if (shouldWildEvent(world, rng)) return wildEvent(world, rng)
  if (shouldCreatureDirectorEvent(world, rng)) return creatureEvent(world, rng)
  if (world.metrics.dominance >= 45) return dominantEvent(world)
  if (world.metrics.stability < 46 && world.metrics.nodeCount < 90) return recoveryEvent()
  if (world.metrics.resourcePressure > 58) return droughtEvent(world)
  if (shouldResourceConvergence(world, rng)) return convergenceEvent(world, rng)
  if (world.resources.length < 58 || world.metrics.nodeCount < 96) return surgeEvent(world, rng)
  return undefined
}

export function applyDirectorEvent(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const now = Date.now()
  const prepared = { ...world, logs: [toLog(event, now), ...world.logs], clock: { ...world.clock, lastEventAt: now } }
  if (event.type === 'great-famine') return applyGreatFamine(prepared, event, rng)
  if (event.type === 'territory-war') return applyTerritoryWar(prepared, event, rng)
  if (event.type === 'defection-wave') return applyDefectionWave(prepared, event, rng)
  if (event.type === 'territory-expansion') return applyExpansionCampaign(prepared, event.clusterId, event.sector?.id)
  if (isWildEventType(event.type)) {
    return applyWildEvent(prepared, { type: event.type, message: event.message, sector: event.sector, clusterId: event.clusterId, targetClusterId: event.targetClusterId }, rng)
  }
  if (event.type === 'ritual-gathering' || event.type === 'internal-feud') return applyCreatureEvent(prepared, event.type, rng)
  if (event.type === 'resource-convergence') return applyResourceConvergence(prepared, event, rng)
  if (event.type === 'resource-drought') return applyResourceDrought(prepared, event, rng)
  if (event.type === 'resource-surge' && event.sector) {
    return { ...prepared, resources: appendBudgetedResources(prepared.resources, buildResources(rng, RESOURCE_BATCH_SIZE, event.sector), resourceLimitFor(prepared)) }
  }
  if (event.type === 'cluster-deprecation') {
    return { ...prepared, clusters: deprecateCluster(prepared, event.clusterId, now) }
  }
  return prepared
}

function deprecationEvent(clusterId: string, code: string): DirectorEvent {
  return {
    type: 'cluster-deprecation',
    clusterId,
    message: `Cluster ${code} deprecated due to low activity.`,
  }
}

function dominantEvent(world: WorldState): DirectorEvent {
  const cluster = [...world.clusters].sort((a, b) => b.population - a.population)[0]
  return { type: 'dominant-cluster', message: `Cluster ${cluster.code} reached dominant state.` }
}

function recoveryEvent(): DirectorEvent {
  return { type: 'recovery-window', message: 'Recovery window opened after instability.' }
}

function greatFamineEvent(world: WorldState): DirectorEvent {
  const sector = crowdedSector(world)
  return { type: 'great-famine', sector, message: `Great famine cycle opened near ${sector.name}; resource spawning is suppressed.` }
}

function territoryWarEvent(world: WorldState): DirectorEvent {
  const sector = contestedSector(world) ?? crowdedSector(world)
  return { type: 'territory-war', sector, message: `Territory war front erupted in ${sector.name}.` }
}

function defectionEvent(world: WorldState): DirectorEvent {
  const source = dominantCluster(world)
  const target = weakestCluster(world, source?.id)
  return {
    type: 'defection-wave',
    clusterId: source?.id,
    targetClusterId: target?.id,
    message: `Defection wave split Cluster ${source?.code ?? '-'} toward Cluster ${target?.code ?? '-'}.`,
  }
}

function expansionEvent(world: WorldState, rng: Rng): DirectorEvent {
  const candidate = findExpansionCandidate(world, rng())
  return {
    type: 'territory-expansion',
    clusterId: candidate?.cluster.id,
    sector: candidate?.sector,
    message: `Cluster ${candidate?.cluster.code ?? '-'} opened an expansion front toward ${candidate?.sector.name ?? 'unknown sector'}.`,
  }
}

function wildEvent(world: WorldState, rng: Rng): DirectorEvent {
  return chooseWildEvent(world, rng) ?? recoveryEvent()
}

function creatureEvent(world: WorldState, rng: Rng): DirectorEvent {
  const type = shouldCreatureEvent(world, rng)
  return type ? { type, message: creatureEventMessage(world, type) } : recoveryEvent()
}

function convergenceEvent(world: WorldState, rng: Rng): DirectorEvent {
  const sector = pick(world.sectors, rng)
  return { type: 'resource-convergence', sector, message: `Resource pocket condensed in ${sector.name}.` }
}

function droughtEvent(world: WorldState): DirectorEvent {
  const sector = [...world.sectors].sort((a, b) => b.nodeDensity - a.nodeDensity)[0]
  return { type: 'resource-drought', sector, message: `Resource shortage detected in ${sector.name}.` }
}

function surgeEvent(world: WorldState, rng: Rng): DirectorEvent {
  const quietSectors = world.sectors.filter((sector) => sector.resourceDensity < 0.5)
  const sector = pick(quietSectors.length > 0 ? quietSectors : world.sectors, rng)
  return { type: 'resource-surge', sector, message: `Resource density increased in ${sector.name}.` }
}

function shouldGreatFamine(world: WorldState, rng: Rng) {
  if (isFamineActive(world) || world.tickCount - (world.ecology.lastCollapseTick ?? 0) < FAMINE_DURATION_TICKS) return false
  const critical = world.metrics.nodeCount > 320 && world.metrics.resourcePressure > 48
  const crowded = world.metrics.nodeCount > 290 && chance(rng, 0.36)
  const starving = world.metrics.nodeCount > 240 && world.metrics.resourcePressure > 40 && chance(rng, 0.48)
  return critical || crowded || starving
}

function shouldTerritoryWar(world: WorldState, rng: Rng) {
  if (isWarActive(world) || world.metrics.nodeCount < 130) return false
  const contested = world.territories.filter((territory) => territory.contestedBy.length > 0).length
  const pressure = world.metrics.resourcePressure / 100
  return (contested >= 2 && chance(rng, 0.42 + pressure * 0.24)) || (world.metrics.resourcePressure > 58 && chance(rng, 0.22))
}

function shouldDefectionWave(world: WorldState, rng: Rng) {
  if (world.tickCount - (world.ecology.lastDefectionTick ?? 0) < DEFECTION_COOLDOWN_TICKS) return false
  const activeClusters = world.clusters.filter((cluster) => cluster.population > 0)
  const dominant = dominantCluster(world)
  const canSplit = Boolean(dominant && weakestCluster(world, dominant.id) && world.metrics.nodeCount > 120)
  const monopoly = world.metrics.dominance >= 68 && chance(rng, 0.68)
  const lowDiversity = activeClusters.length <= 4 && world.metrics.nodeCount > 160 && chance(rng, 0.56)
  return canSplit && (monopoly || lowDiversity)
}

function shouldTerritoryExpansion(world: WorldState, rng: Rng) {
  if (isExpansionActive(world) || isFamineActive(world) || isWarActive(world)) return false
  if (world.tickCount - (world.ecology.lastExpansionTick ?? 0) < EXPANSION_COOLDOWN_TICKS) return false
  if (world.metrics.nodeCount < 120 || world.territories.length < 6) return false
  const candidate = findExpansionCandidate(world, rng())
  if (!candidate) return false
  const stableFront = world.metrics.stability > 62 && chance(rng, 0.32)
  const hungryFront = world.metrics.resourcePressure > 45 && chance(rng, 0.28)
  const crowdedFront = candidate.cluster.population > 28 && chance(rng, 0.22)
  return stableFront || hungryFront || crowdedFront
}

function shouldWildEvent(world: WorldState, rng: Rng) {
  if (isWildActive(world) || world.tickCount - (world.ecology.lastWildTick ?? 0) < WILD_EVENT_COOLDOWN_TICKS) return false
  if (world.metrics.nodeCount < 80 || world.clusters.filter((cluster) => cluster.population > 0).length < 3) return false
  const unstableWorld = world.metrics.stability < 72 && chance(rng, 0.34)
  const crowdedWorld = world.metrics.nodeCount > 150 && chance(rng, 0.28)
  const quietWorld = world.logs.filter((log) => log.type !== 'system').length < 4 && chance(rng, 0.24)
  const candidate = chooseWildEvent(world, rng)
  return Boolean(candidate) && (unstableWorld || crowdedWorld || quietWorld || chance(rng, 0.12))
}

function shouldCreatureDirectorEvent(world: WorldState, rng: Rng) {
  if (world.tickCount < 160 || world.metrics.nodeCount < 90) return false
  return Boolean(shouldCreatureEvent(world, rng))
}

function shouldResourceConvergence(world: WorldState, rng: Rng) {
  if (isResourceConcentrated(world) || isFamineActive(world)) return false
  const scarcity = world.metrics.resourcePressure > 34 && chance(rng, 0.22)
  const lowResource = world.resources.length < 48 && chance(rng, 0.34)
  return scarcity || lowResource
}

function applyGreatFamine(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const resources = keepResourceShare(world.resources, rng, 0.34)
  const leadIds = new Set(world.clusters.map((cluster) => cluster.leadNodeId).filter((id): id is string => Boolean(id)))
  const nodes = collapseHungryNodes(world.nodes, rng, world.metrics.resourcePressure, leadIds)
  return {
    ...world,
    nodes,
    resources,
    ecology: {
      ...world.ecology,
      famineUntilTick: world.tickCount + FAMINE_DURATION_TICKS,
      resourceConcentrationSectorId: event.sector?.id,
      concentrationUntilTick: world.tickCount + RESOURCE_CONVERGENCE_DURATION_TICKS,
      lastCollapseTick: world.tickCount,
    },
  }
}

function applyTerritoryWar(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const sector = event.sector
  const nodes = sector ? resolveWarCasualties(world, sector, rng) : world.nodes
  return { ...world, nodes, ecology: { ...world.ecology, warUntilTick: world.tickCount + WAR_DURATION_TICKS } }
}

function applyDefectionWave(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const source = world.clusters.find((cluster) => cluster.id === event.clusterId)
  const target = world.clusters.find((cluster) => cluster.id === event.targetClusterId)
  if (!source || !target) return world
  const candidates = world.nodes.filter((node) => node.clusterId === source.id && node.id !== source.leadNodeId)
  const count = Math.max(2, Math.floor(candidates.length * defectionRate(world)))
  const selected = new Set(pickDefectors(candidates, count, rng).map((node) => node.id))
  const nodes = world.nodes.map((node) => selected.has(node.id) ? defectNode(node, target.id, target.color) : node)
  return { ...world, nodes, ecology: { ...world.ecology, lastDefectionTick: world.tickCount } }
}

function applyResourceConvergence(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  if (!event.sector) return world
  const resources = appendBudgetedResources(world.resources, buildResources(rng, RESOURCE_BATCH_SIZE, event.sector), resourceLimitFor(world))
  const ecology = {
    ...world.ecology,
    resourceConcentrationSectorId: event.sector.id,
    concentrationUntilTick: world.tickCount + RESOURCE_CONVERGENCE_DURATION_TICKS,
  }
  return { ...world, resources, ecology }
}

function applyResourceDrought(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  if (!event.sector) return world
  const resources = world.resources.filter((resource) => !containsResource(event.sector!, resource) || chance(rng, 0.44))
  return { ...world, resources }
}

function collapseHungryNodes(nodes: SimulationNode[], rng: Rng, resourcePressure: number, leadIds: Set<string>) {
  const collapse = Math.min(0.42, Math.max(0.14, resourcePressure / 220 + Math.max(0, nodes.length - 240) / 720))
  return nodes
    .map((node) => {
      const leadBuffer = leadIds.has(node.id) ? 0.45 : 1
      return { ...node, energy: node.energy - (7 + (1 - node.gene.resilience) * 12) * leadBuffer, state: 'avoid' as const }
    })
    .filter((node) => leadIds.has(node.id) || (node.energy > 4 && chance(rng, Math.max(0.42, 1 - collapse + node.gene.resilience * 0.34))))
}

function resolveWarCasualties(world: WorldState, sector: Sector, rng: Rng) {
  const leadIds = new Set(world.clusters.map((cluster) => cluster.leadNodeId).filter((id): id is string => Boolean(id)))
  return world.nodes
    .map((node) => {
      if (!containsNode(sector, node)) return node
      const leadBuffer = leadIds.has(node.id) ? 0.45 : 1
      return { ...node, energy: node.energy - (8 + node.gene.aggression * 8) * leadBuffer, state: 'avoid' as const }
    })
    .filter((node) => leadIds.has(node.id) || !containsNode(sector, node) || chance(rng, 0.5 + node.gene.resilience * 0.32))
}

function keepResourceShare(resources: Resource[], rng: Rng, share: number) {
  return resources.filter(() => chance(rng, share))
}

function crowdedSector(world: WorldState) {
  return [...world.sectors].sort((a, b) => b.nodeDensity - a.nodeDensity)[0] ?? world.sectors[0]
}

function dominantCluster(world: WorldState) {
  return [...world.clusters].sort((a, b) => b.population - a.population)[0]
}

function weakestCluster(world: WorldState, excludedId: string | undefined) {
  return [...world.clusters].filter((cluster) => cluster.id !== excludedId).sort((a, b) => a.population - b.population)[0]
}

function defectionRate(world: WorldState) {
  return Math.min(0.22, 0.08 + Math.max(0, world.metrics.dominance - 60) / 180)
}

function pickDefectors(nodes: SimulationNode[], count: number, rng: Rng) {
  return [...nodes]
    .sort((a, b) => a.energy - b.energy || rng() - 0.5)
    .slice(0, count)
}

function defectNode(node: SimulationNode, clusterId: string, color: string): SimulationNode {
  return {
    ...node,
    clusterId,
    color,
    state: 'avoid',
    energy: Math.max(18, node.energy * 0.82),
    lastSpawnTick: node.lastSpawnTick + 40,
  }
}

function contestedSector(world: WorldState) {
  const territory = world.territories.find((item) => item.contestedBy.length > 0)
  return territory ? world.sectors.find((sector) => sector.id === territory.sectorId) : undefined
}

function containsNode(sector: Sector, node: SimulationNode) {
  return node.x >= sector.x && node.x <= sector.x + sector.width && node.y >= sector.y && node.y <= sector.y + sector.height
}

function containsResource(sector: Sector, resource: Resource) {
  return resource.x >= sector.x && resource.x <= sector.x + sector.width && resource.y >= sector.y && resource.y <= sector.y + sector.height
}

function toLog(event: DirectorEvent, at: number): ActivityLogEntry {
  return { id: `L-${at}-${event.type}`, at, type: event.type, message: event.message }
}

function deprecateCluster(world: WorldState, clusterId: string | undefined, now: number) {
  return world.clusters.map((cluster) => {
    if (cluster.id !== clusterId) return cluster
    return { ...cluster, deprecatedAt: now, history: [...cluster.history, 'Deprecated due to low activity.'] }
  })
}

function isWildEventType(type: EventType): type is WildEventKind {
  return type === 'wild-migration' || type === 'schism' || type === 'anomaly-bloom' || type === 'resource-mutation' || type === 'leader-frenzy'
}
