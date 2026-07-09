import { RESOURCE_BATCH_SIZE } from './constants'
import { buildResources } from './factories'
import { pick, type Rng } from './rng'
import type { ActivityLogEntry, EventType, Sector, WorldState } from './types'

type DirectorEvent = {
  type: EventType
  message: string
  sector?: Sector
  clusterId?: string
}

export function evaluateDirector(world: WorldState, rng: Rng): DirectorEvent | undefined {
  const deprecated = world.clusters.find((cluster) => cluster.population === 0 && !cluster.deprecatedAt)
  if (deprecated) return deprecationEvent(deprecated.id, deprecated.code)
  if (world.metrics.dominance >= 45) return dominantEvent(world)
  if (world.metrics.stability < 46 && world.metrics.nodeCount < 90) return recoveryEvent()
  if (world.metrics.resourcePressure > 58) return droughtEvent(world)
  if (world.resources.length < 95 || world.metrics.nodeCount < 96) return surgeEvent(world, rng)
  return undefined
}

export function applyDirectorEvent(world: WorldState, event: DirectorEvent, rng: Rng): WorldState {
  const now = Date.now()
  const logs = [toLog(event, now), ...world.logs]
  const resources = event.type === 'resource-surge' && event.sector
    ? [...world.resources, ...buildResources(rng, RESOURCE_BATCH_SIZE, event.sector)]
    : world.resources
  const clusters = event.type === 'cluster-deprecation'
    ? deprecateCluster(world, event.clusterId, now)
    : world.clusters

  return { ...world, clusters, resources, logs, clock: { ...world.clock, lastEventAt: now } }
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

function droughtEvent(world: WorldState): DirectorEvent {
  const sector = [...world.sectors].sort((a, b) => b.nodeDensity - a.nodeDensity)[0]
  return { type: 'resource-drought', sector, message: `Resource shortage detected in ${sector.name}.` }
}

function surgeEvent(world: WorldState, rng: Rng): DirectorEvent {
  const quietSectors = world.sectors.filter((sector) => sector.resourceDensity < 0.5)
  const sector = pick(quietSectors.length > 0 ? quietSectors : world.sectors, rng)
  return { type: 'resource-surge', sector, message: `Resource density increased in ${sector.name}.` }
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
