import {
  FAMINE_DURATION_TICKS,
  MAX_RESOURCES,
  RESOURCE_BATCH_SIZE,
  RESOURCE_CONVERGENCE_DURATION_TICKS,
  WAR_DURATION_TICKS,
} from './constants'
import { isFamineActive, isResourceConcentrated, isWarActive } from './ecology'
import { buildResources } from './factories'
import { chance, pick, type Rng } from './rng'
import type { ActivityLogEntry, EventType, Resource, Sector, SimulationNode, WorldState } from './types'

type DirectorEvent = {
  type: EventType
  message: string
  sector?: Sector
  clusterId?: string
}

export function evaluateDirector(world: WorldState, rng: Rng): DirectorEvent | undefined {
  const deprecated = world.clusters.find((cluster) => cluster.population === 0 && !cluster.deprecatedAt)
  if (deprecated) return deprecationEvent(deprecated.id, deprecated.code)
  if (shouldGreatFamine(world, rng)) return greatFamineEvent(world)
  if (shouldTerritoryWar(world, rng)) return territoryWarEvent(world)
  if (world.metrics.dominance >= 45) return dominantEvent(world)
  if (world.metrics.stability < 46 && world.metrics.nodeCount < 90) return recoveryEvent()
  if (world.metrics.resourcePressure > 58) return droughtEvent(world)
  if (shouldResourceConvergence(world, rng)) return convergenceEvent(world, rng)
  if (world.resources.length < 95 || world.metrics.nodeCount < 96) return surgeEvent(world, rng)
  return undefined
}

export function applyDirectorEvent(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const now = Date.now()
  const prepared = { ...world, logs: [toLog(event, now), ...world.logs], clock: { ...world.clock, lastEventAt: now } }
  if (event.type === 'great-famine') return applyGreatFamine(prepared, event, rng)
  if (event.type === 'territory-war') return applyTerritoryWar(prepared, event, rng)
  if (event.type === 'resource-convergence') return applyResourceConvergence(prepared, event, rng)
  if (event.type === 'resource-drought') return applyResourceDrought(prepared, event, rng)
  if (event.type === 'resource-surge' && event.sector) {
    return { ...prepared, resources: [...prepared.resources, ...buildResources(rng, RESOURCE_BATCH_SIZE, event.sector)].slice(-prepared.settings.maxResources) }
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

function shouldResourceConvergence(world: WorldState, rng: Rng) {
  if (isResourceConcentrated(world) || isFamineActive(world)) return false
  const scarcity = world.metrics.resourcePressure > 34 && chance(rng, 0.22)
  const lowResource = world.resources.length < 82 && chance(rng, 0.34)
  return scarcity || lowResource
}

function applyGreatFamine(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const resources = keepResourceShare(world.resources, rng, 0.34)
  const nodes = collapseHungryNodes(world.nodes, rng, world.metrics.resourcePressure)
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
  const nodes = sector ? resolveWarCasualties(world.nodes, sector, rng) : world.nodes
  return { ...world, nodes, ecology: { ...world.ecology, warUntilTick: world.tickCount + WAR_DURATION_TICKS } }
}

function applyResourceConvergence(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  if (!event.sector) return world
  const resources = [...world.resources, ...buildResources(rng, RESOURCE_BATCH_SIZE * 3, event.sector)].slice(-Math.min(MAX_RESOURCES, world.settings.maxResources))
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

function collapseHungryNodes(nodes: SimulationNode[], rng: Rng, resourcePressure: number) {
  const collapse = Math.min(0.42, Math.max(0.14, resourcePressure / 220 + Math.max(0, nodes.length - 240) / 720))
  return nodes
    .map((node) => ({ ...node, energy: node.energy - 7 - (1 - node.gene.resilience) * 12, state: 'avoid' as const }))
    .filter((node) => node.energy > 4 && chance(rng, Math.max(0.42, 1 - collapse + node.gene.resilience * 0.34)))
}

function resolveWarCasualties(nodes: SimulationNode[], sector: Sector, rng: Rng) {
  return nodes
    .map((node) => {
      if (!containsNode(sector, node)) return node
      return { ...node, energy: node.energy - 8 - node.gene.aggression * 8, state: 'avoid' as const }
    })
    .filter((node) => !containsNode(sector, node) || chance(rng, 0.5 + node.gene.resilience * 0.32))
}

function keepResourceShare(resources: Resource[], rng: Rng, share: number) {
  return resources.filter(() => chance(rng, share))
}

function crowdedSector(world: WorldState) {
  return [...world.sectors].sort((a, b) => b.nodeDensity - a.nodeDensity)[0] ?? world.sectors[0]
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
