import {
  BASE_ENERGY_DRAIN,
  BASE_REPLICATION_CHANCE,
  CYCLE_INTERVAL_MS,
  LOG_LIMIT,
  MAX_RESOURCES,
  REPLICATION_COST,
  REPLICATION_ENERGY,
  RESOURCE_BATCH_SIZE,
  RESOURCE_CONSUME_RADIUS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants'
import { applyDirectorEvent, evaluateDirector } from './director'
import { energyDrainMultiplier, replicationPressureFactor, resourceBatchSizeFor, resourceTargetFor, spawnSectorFor } from './ecology'
import { buildInitialWorld, buildResources, createChild } from './factories'
import { distanceSquared, keepInsideWorld, normalize } from './geometry'
import { resolveInteractions } from './interaction'
import { updateLeadership } from './leadership'
import { calculateMetrics, refreshClusters, refreshSectors } from './metrics'
import { decideMovement } from './movement'
import { applyMutations } from './mutation'
import { appendDailySummary, updateRecords } from './records'
import { getSpeciesProfile } from './species'
import { updateTerritories } from './territory'
import { chance, createSeededRng, nextRange, pick, type Rng } from './rng'
import type { Resource, SimulationAction, SimulationNode, WorldState } from './types'

type TickResult = {
  nodes: SimulationNode[]
  resources: Resource[]
  terminated: number
  replicated: number
}

export function createInitialWorld(seed: string) {
  const rng = createSeededRng(seed)
  const world = buildInitialWorld(seed, rng)
  return finalizeWorld(world, 0, 0)
}

export function tickWorld(world: WorldState, deltaMs: number): WorldState {
  const rng = createSeededRng(`${world.seed}:${world.tickCount}`)
  const moved = advanceNodes(world, rng, deltaMs / 16.67)
  const clock = advanceClock(world, deltaMs)
  const updated = { ...world, ...moved, tickCount: world.tickCount + 1, clock }
  const withMetrics = finalizeWorld(updated, moved.terminated, moved.replicated)
  const withLeadership = updateLeadership(withMetrics, rng)
  const withMutations = applyMutations(withLeadership, rng)
  const withTerritories = updateTerritories(withMutations, rng)
  const withInteractions = resolveInteractions(withTerritories, rng)
  const withDirector = runDirector(withInteractions, rng)
  return trimLogs({ ...withDirector, records: updateRecords(withDirector) })
}

export function applySimulationAction(world: WorldState, action: SimulationAction): WorldState {
  if (action.type === 'archive-snapshot') return appendDailySummary(world)
  if (action.type === 'reduce-noise') return reduceNoise(world)
  return allocateResource(world, action.sectorId)
}

function advanceNodes(world: WorldState, rng: Rng, speedMultiplier: number): TickResult {
  const resources = [...world.resources]
  const nodes: SimulationNode[] = []
  let terminated = 0
  let replicated = 0
  let projectedCount = world.nodes.length

  for (const node of world.nodes) {
    const moved = moveNode(node, world, resources, rng, speedMultiplier)
    const fed = consumeResource(moved, world, resources)
    if (isTerminated(fed)) {
      terminated += 1
      projectedCount -= 1
      continue
    }
    const child = maybeReplicate(fed, world, rng, projectedCount)
    nodes.push(child.parent)
    if (child.node) {
      nodes.push(child.node)
      replicated += 1
      projectedCount += 1
    }
  }
  const agedResources = ageResources(resources, speedMultiplier)
  return { nodes, resources: replenishResources(world, agedResources, rng), terminated, replicated }
}

function moveNode(node: SimulationNode, world: WorldState, resources: Resource[], rng: Rng, speedMultiplier: number): SimulationNode {
  const decision = decideMovement(node, world, resources)
  const vector = decision.target ? decision.vector : drift(node, rng)
  const speed = node.gene.speed * speedMultiplier
  const position = keepInsideWorld(node.x + vector.x * speed, node.y + vector.y * speed)
  const drain = BASE_ENERGY_DRAIN * speedMultiplier * energyDrainMultiplier(world)
  const energy = node.energy - drain * (1.2 - node.gene.efficiency)
  return { ...node, ...position, vx: vector.x, vy: vector.y, energy, age: node.age + speedMultiplier * 16.67, state: decision.target ? 'seek' : 'idle' }
}

function consumeResource(node: SimulationNode, world: WorldState, resources: Resource[]): SimulationNode {
  const range = RESOURCE_CONSUME_RADIUS ** 2
  const index = resources.findIndex((resource) => distanceSquared(node.x, node.y, resource.x, resource.y) < range)
  if (index < 0) return node

  const [resource] = resources.splice(index, 1)
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const affinity = profile.resourceAffinity[resource.type]
  const risk = (resource.volatilityRisk || 0) * (1 - profile.riskTolerance)
  const nutrition = resource.nutrition || resource.amount
  const bonus = nutrition * affinity - risk * 12
  const volatility = resource.type === 'unstable' ? node.gene.volatility * 0.04 : 0
  return { ...node, energy: Math.min(150, node.energy + bonus), gene: { ...node.gene, volatility: Math.min(0.95, node.gene.volatility + volatility) }, state: 'group' }
}

function maybeReplicate(node: SimulationNode, world: WorldState, rng: Rng, projectedCount: number) {
  const canReplicate = node.energy >= REPLICATION_ENERGY && projectedCount < world.settings.maxNodes
  const pressureFactor = replicationPressureFactor(world, projectedCount)
  const shouldReplicate = canReplicate && chance(rng, node.gene.replication * BASE_REPLICATION_CHANCE * pressureFactor)
  if (!shouldReplicate) return { parent: node }

  const childId = `N-${world.tickCount}-${node.id}-${Math.floor(rng() * 10_000)}`
  const child = createChild(node, rng, childId)
  const parent = { ...node, energy: node.energy - REPLICATION_COST, childIds: [...node.childIds, child.id] }
  return { parent, node: child }
}

function drift(node: SimulationNode, rng: Rng) {
  if (chance(rng, node.gene.curiosity * 0.08)) {
    return normalize(nextRange(rng, -1, 1), nextRange(rng, -1, 1))
  }
  return normalize(node.vx || nextRange(rng, -1, 1), node.vy || nextRange(rng, -1, 1))
}

function isTerminated(node: SimulationNode) {
  const outside = node.x < 0 || node.x > WORLD_WIDTH || node.y < 0 || node.y > WORLD_HEIGHT
  return node.energy <= 0 || node.age >= node.gene.lifespan || outside
}

function ageResources(resources: Resource[], speedMultiplier: number) {
  return resources
    .map((resource) => ({ ...resource, amount: resource.amount - resource.decayRate * speedMultiplier }))
    .filter((resource) => resource.amount > 1)
}

function replenishResources(world: WorldState, resources: Resource[], rng: Rng) {
  const target = resourceTargetFor(world)
  if (resources.length >= target) return resources

  const sector = spawnSectorFor(world, rng)
  const count = resourceBatchSizeFor(world, target - resources.length)
  return [...resources, ...buildResources(rng, count, sector)].slice(-world.settings.maxResources)
}

function advanceClock(world: WorldState, deltaMs: number) {
  const elapsedMs = world.clock.elapsedMs + deltaMs
  return { ...world.clock, elapsedMs, cycle: Math.floor(elapsedMs / CYCLE_INTERVAL_MS) }
}

function finalizeWorld(world: WorldState, terminated: number, replicated: number): WorldState {
  const withClusters = { ...world, clusters: refreshClusters(world) }
  const withSectors = { ...withClusters, sectors: refreshSectors(withClusters) }
  return { ...withSectors, metrics: calculateMetrics(withSectors, terminated, replicated) }
}

function runDirector(world: WorldState, rng: Rng): WorldState {
  if (world.clock.elapsedMs - world.clock.lastEventCheckAt < CYCLE_INTERVAL_MS) return world

  const event = evaluateDirector(world, rng)
  const checked = { ...world, clock: { ...world.clock, lastEventCheckAt: world.clock.elapsedMs } }
  if (!event || suppressEvent(world, rng)) return checked
  return applyDirectorEvent(checked, event, rng)
}

function suppressEvent(world: WorldState, rng: Rng) {
  return world.settings.isNoiseReduced && chance(rng, 0.66)
}

function trimLogs(world: WorldState): WorldState {
  return { ...world, logs: world.logs.slice(0, LOG_LIMIT) }
}

function allocateResource(world: WorldState, sectorId?: string): WorldState {
  const rng = createSeededRng(`${world.seed}:resource:${world.tickCount}`)
  const sector = sectorId ? world.sectors.find((item) => item.id === sectorId) : pick(world.sectors, rng)
  const resources = [...world.resources, ...buildResources(rng, RESOURCE_BATCH_SIZE, sector)].slice(-MAX_RESOURCES)
  return trimLogs({ ...world, resources, logs: [resourceLog(sector?.name ?? 'Sector 01'), ...world.logs] })
}

function reduceNoise(world: WorldState): WorldState {
  const message = world.settings.isNoiseReduced ? 'System returned to normal monitoring.' : 'System entered silent cycle.'
  const settings = { ...world.settings, isNoiseReduced: !world.settings.isNoiseReduced }
  return trimLogs({ ...world, settings, logs: [systemLog(message), ...world.logs] })
}

function resourceLog(sectorName: string) {
  return systemLog(`Resource density increased in ${sectorName}.`)
}

function systemLog(message: string) {
  const at = Date.now()
  return { id: `L-${at}-${message}`, at, type: 'system' as const, message }
}
