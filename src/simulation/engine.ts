import {
  BASE_ENERGY_DRAIN,
  BASE_REPLICATION_CHANCE,
  CYCLE_INTERVAL_MS,
  LOG_LIMIT,
  PAIR_SPAWN_COOLDOWN_TICKS,
  PAIR_SPAWN_RADIUS,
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
import { createMovementContext, decideMovement, type MovementContext } from './movement'
import { applyMutations } from './mutation'
import { appendDailySummary, updateRecords } from './records'
import { appendBudgetedResources, enforceResourceBudget, resourceLimitFor } from './resourceBudget'
import { getSpeciesProfile } from './species'
import { indexNodesBySector, nearbySectors } from './spatial'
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
  const budgeted = enforceResourceBudget(world)
  const rng = createSeededRng(`${budgeted.seed}:${budgeted.tickCount}`)
  const moved = advanceNodes(budgeted, rng, deltaMs / 16.67)
  const clock = advanceClock(world, deltaMs)
  const updated = { ...budgeted, ...moved, tickCount: budgeted.tickCount + 1, clock }
  const withMetrics = finalizeWorld(updated, moved.terminated, moved.replicated)
  const withLeadership = updateLeadership(withMetrics, rng)
  const withMutations = applyMutations(withLeadership, rng)
  const withTerritories = updateTerritories(withMutations, rng)
  const withInteractions = resolveInteractions(withTerritories, rng)
  const withDirector = runDirector(withInteractions, rng)
  const withBudget = enforceResourceBudget(withDirector)
  return trimLogs({ ...withBudget, records: updateRecords(withBudget) })
}

export function applySimulationAction(world: WorldState, action: SimulationAction): WorldState {
  if (action.type === 'archive-snapshot') return appendDailySummary(world)
  if (action.type === 'reduce-noise') return reduceNoise(world)
  return allocateResource(world, action.sectorId)
}

function advanceNodes(world: WorldState, rng: Rng, speedMultiplier: number): TickResult {
  const resources = [...world.resources]
  const availableResourceIds = new Set(resources.map((resource) => resource.id))
  const movementContext = createMovementContext(world, resources, availableResourceIds)
  const nodes: SimulationNode[] = []
  let terminated = 0

  for (const node of world.nodes) {
    const moved = moveNode(node, world, resources, movementContext, rng, speedMultiplier)
    const fed = consumeResource(moved, world, resources, movementContext)
    if (isTerminated(fed)) {
      terminated += 1
      continue
    }
    nodes.push(fed)
  }
  const spawned = spawnPairChildren(nodes, world, rng)
  const agedResources = ageResources(resources, speedMultiplier)
  return {
    nodes: spawned.nodes,
    resources: replenishResources({ ...world, nodes: spawned.nodes }, agedResources, rng),
    terminated,
    replicated: spawned.replicated,
  }
}

function moveNode(
  node: SimulationNode,
  world: WorldState,
  resources: Resource[],
  context: MovementContext,
  rng: Rng,
  speedMultiplier: number,
): SimulationNode {
  const decision = decideMovement(node, world, resources, context)
  const desired = decision.target ? decision.vector : drift(node, rng)
  const vector = smoothVector(node, desired)
  const speed = node.gene.speed * speedMultiplier * targetSpeedFactor(node, decision.target)
  const position = keepInsideWorld(node.x + vector.x * speed, node.y + vector.y * speed)
  const drain = BASE_ENERGY_DRAIN * speedMultiplier * energyDrainMultiplier(world)
  const energy = node.energy - drain * (1.2 - node.gene.efficiency)
  return { ...node, ...position, vx: vector.x, vy: vector.y, energy, age: node.age + speedMultiplier * 16.67, state: decision.target ? 'seek' : 'idle' }
}

function consumeResource(node: SimulationNode, world: WorldState, resources: Resource[], context: MovementContext): SimulationNode {
  const range = RESOURCE_CONSUME_RADIUS ** 2
  const index = consumableResourceIndex(node, resources, context, range)
  if (index < 0) return node

  const [resource] = resources.splice(index, 1)
  context.availableResourceIds.delete(resource.id)
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const affinity = profile.resourceAffinity[resource.type]
  const risk = (resource.volatilityRisk || 0) * (1 - profile.riskTolerance)
  const nutrition = resource.nutrition || resource.amount
  const bonus = nutrition * affinity - risk * 12
  const volatility = resource.type === 'unstable' ? node.gene.volatility * 0.04 : 0
  return { ...node, energy: Math.min(150, node.energy + bonus), gene: { ...node.gene, volatility: Math.min(0.95, node.gene.volatility + volatility) }, state: 'group' }
}

function spawnPairChildren(nodes: SimulationNode[], world: WorldState, rng: Rng) {
  let next = [...nodes]
  let projectedCount = next.length
  let replicated = 0
  const used = new Set<string>()
  const nodeIndex = indexNodesBySector(world, nodes)

  for (const parent of nodes) {
    if (projectedCount >= world.settings.maxNodes) break
    if (used.has(parent.id) || !canSpawn(parent, world.tickCount)) continue
    const partner = findSpawnPartner(parent, nodeIndex, world, used)
    if (!partner || !canPairSpawn(parent, partner, world, projectedCount)) continue
    const child = createPairChild(parent, partner, world, rng)
    used.add(parent.id)
    used.add(partner.id)
    next = applySpawnCost(next, parent.id, partner.id, child, world.tickCount)
    next.push(child)
    projectedCount += 1
    replicated += 1
  }

  return { nodes: next, replicated }
}

function consumableResourceIndex(
  node: SimulationNode,
  resources: Resource[],
  context: MovementContext,
  range: number,
) {
  for (const resource of nearbyConsumables(node, context)) {
    if (!context.availableResourceIds.has(resource.id)) continue
    if (distanceSquared(node.x, node.y, resource.x, resource.y) >= range) continue
    const index = resources.findIndex((item) => item.id === resource.id)
    if (index >= 0) return index
  }
  return -1
}

function nearbyConsumables(node: SimulationNode, context: MovementContext) {
  return nearbySectors(context.world, node.x, node.y, RESOURCE_CONSUME_RADIUS * 2)
    .flatMap((sector) => context.resourcesBySector.get(sector.id) ?? [])
}

function drift(node: SimulationNode, rng: Rng) {
  if (chance(rng, node.gene.curiosity * 0.08)) {
    return normalize(nextRange(rng, -1, 1), nextRange(rng, -1, 1))
  }
  return normalize(node.vx || nextRange(rng, -1, 1), node.vy || nextRange(rng, -1, 1))
}

function isTerminated(node: SimulationNode) {
  const outside = node.x < 0 || node.x > WORLD_WIDTH || node.y < 0 || node.y > WORLD_HEIGHT
  return node.energy <= 0 || outside
}

function smoothVector(node: SimulationNode, desired: { x: number; y: number }) {
  return normalize(node.vx * 0.68 + desired.x * 0.32, node.vy * 0.68 + desired.y * 0.32)
}

function targetSpeedFactor(node: SimulationNode, target: Resource | undefined) {
  if (!target) return 1
  const distance = Math.sqrt(distanceSquared(node.x, node.y, target.x, target.y))
  return Math.max(0.38, Math.min(1, distance / 18))
}

function canSpawn(node: SimulationNode, tickCount: number) {
  return node.energy >= REPLICATION_ENERGY && tickCount - node.lastSpawnTick >= PAIR_SPAWN_COOLDOWN_TICKS
}

function canPairSpawn(first: SimulationNode, second: SimulationNode, world: WorldState, projectedCount: number) {
  const pressure = replicationPressureFactor(world, projectedCount)
  const vitality = (first.gene.replication + second.gene.replication) * 0.5
  return vitality * pressure >= BASE_REPLICATION_CHANCE
}

function findSpawnPartner(
  parent: SimulationNode,
  nodeIndex: Map<string, SimulationNode[]>,
  world: WorldState,
  used: Set<string>,
) {
  return nearbySectors(world, parent.x, parent.y, PAIR_SPAWN_RADIUS)
    .flatMap((sector) => nodeIndex.get(sector.id) ?? [])
    .filter((node) => node.id !== parent.id && node.clusterId === parent.clusterId)
    .filter((node) => !used.has(node.id) && canSpawn(node, world.tickCount))
    .filter((node) => distanceSquared(parent.x, parent.y, node.x, node.y) <= PAIR_SPAWN_RADIUS ** 2)
    .sort((a, b) => distanceSquared(parent.x, parent.y, a.x, a.y) - distanceSquared(parent.x, parent.y, b.x, b.y))[0]
}

function createPairChild(first: SimulationNode, second: SimulationNode, world: WorldState, rng: Rng) {
  const parent = first.energy >= second.energy ? first : second
  const childId = `N-${world.tickCount}-${first.id}-${second.id}-${Math.floor(rng() * 10_000)}`
  const child = createChild(parent, rng, childId)
  return {
    ...child,
    x: (first.x + second.x) * 0.5 + nextRange(rng, -2, 2),
    y: (first.y + second.y) * 0.5 + nextRange(rng, -2, 2),
    parentIds: [first.id, second.id],
    lastSpawnTick: world.tickCount,
  }
}

function applySpawnCost(nodes: SimulationNode[], firstId: string, secondId: string, child: SimulationNode, tickCount: number) {
  return nodes.map((node) => {
    if (node.id !== firstId && node.id !== secondId) return node
    return {
      ...node,
      energy: node.energy - REPLICATION_COST * 0.5,
      childIds: [...node.childIds, child.id],
      lastSpawnTick: tickCount,
    }
  })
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
  return appendBudgetedResources(resources, buildResources(rng, count, sector), resourceLimitFor(world))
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
  const resources = appendBudgetedResources(world.resources, buildResources(rng, RESOURCE_BATCH_SIZE, sector), resourceLimitFor(world))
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
