import { WORLD_HEIGHT, WORLD_WIDTH } from './constants'
import { activeCreatureScent, behaviorFor, memoryFor } from './creatureBehavior'
import { distanceSquared, normalize } from './geometry'
import { getSpeciesProfile, type SpeciesProfile } from './species'
import { indexNodesBySector, indexResourcesBySector, nearbySectors, sectorCenter, sectorForPoint } from './spatial'
import { expansionSector, isExpansionActive } from './territoryExpansion'
import type { Cluster, Resource, Sector, SimulationNode, Territory, WorldState } from './types'
import { isWildTargetCluster, wildAttractionPoint, wildJoinRate } from './wildEcology'

const RESOURCE_SEARCH_RADIUS = 96
const WALL_AVOIDANCE_MARGIN = 34
const WALL_AVOIDANCE_WEIGHT = 2.15
const EXPANSION_WEIGHT = 1.24
const WILD_WEIGHT = 1.32
const CREATURE_WEIGHT = 1.18

export type MovementDecision = {
  vector: { x: number; y: number }
  target?: Resource
}

export type MovementContext = {
  world: WorldState
  clusterById: Map<string, Cluster>
  leadByCluster: Map<string, SimulationNode>
  nodesBySector: Map<string, SimulationNode[]>
  resourcesBySector: Map<string, Resource[]>
  territoriesBySector: Map<string, Territory>
  ownedSectorsByCluster: Map<string, Sector[]>
  availableResourceIds: Set<string>
}

export function createMovementContext(
  world: WorldState,
  resources = world.resources,
  availableResourceIds = new Set(resources.map((resource) => resource.id)),
): MovementContext {
  const clusterById = new Map(world.clusters.map((cluster) => [cluster.id, cluster]))
  const sectorById = new Map(world.sectors.map((sector) => [sector.id, sector]))
  return {
    world,
    clusterById,
    leadByCluster: leadMap(world),
    nodesBySector: indexNodesBySector(world),
    resourcesBySector: indexResourcesBySector(world, resources),
    territoriesBySector: new Map(world.territories.map((territory) => [territory.sectorId, territory])),
    ownedSectorsByCluster: ownedSectorMap(world.territories, sectorById),
    availableResourceIds,
  }
}

export function decideMovement(
  node: SimulationNode,
  world: WorldState,
  resources: Resource[],
  context = createMovementContext(world, resources),
): MovementDecision {
  const cluster = context.clusterById.get(node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const target = selectResource(node, context)
  const guard = guardPostVector(node, context, profile)
  const attraction = target ? normalize(target.x - node.x, target.y - node.y) : fallbackVector(node, guard)
  const social = socialVector(node, context, profile.cohesionRadius)
  const lead = leadVector(node, context)
  const crowd = crowdVector(node, context, profile.separationRadius)
  const wall = wallVector(node)
  const expansion = expansionVector(node, context, profile)
  const wild = wildVector(node, context, profile)
  const creature = creatureVector(node, context)
  const vector = composeVector(profile, attraction, social, lead, crowd, guard, wall, expansion, wild, creature)
  return { vector, target }
}

export function scoreResourceForNode(
  node: SimulationNode,
  resource: Resource,
  world: WorldState,
  context = createMovementContext(world),
) {
  const cluster = context.clusterById.get(node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const sector = sectorForPoint(world, resource.x, resource.y)
  const distance = Math.sqrt(distanceSquared(node.x, node.y, resource.x, resource.y))
  if (distance > Math.max(node.gene.vision, resource.signalRadius || 0)) return -Infinity
  const affinity = profile.resourceAffinity[resource.type] * 72 + primaryFoodBonus(profile.resourceAffinity, resource.type)
  const sectorBonus = sector && profile.sectorAffinity.includes(sector.id) ? 24 : 0
  const territory = sector ? context.territoriesBySector.get(sector.id) : undefined
  const territoryBonus = territory?.ownerClusterId === node.clusterId ? 48 : territory ? -18 : 0
  const expansionBonus = expansionResourceBonus(node, sector, context)
  const wildBonus = wildResourceBonus(node, sector, context)
  const creatureBonus = creatureResourceBonus(node, sector, context)
  const homeBonus = territoryProximityBonus(node, resource, context)
  const riskPenalty = (resource.volatilityRisk || 0) * (1 - profile.riskTolerance) * 30
  const nutrition = resource.nutrition || resource.amount
  return affinity + sectorBonus + territoryBonus + expansionBonus + wildBonus + creatureBonus + homeBonus + nutrition * 0.45 - distance * 0.42 - riskPenalty
}

function composeVector(
  profile: SpeciesProfile,
  attraction: { x: number; y: number },
  social: { x: number; y: number },
  lead: { x: number; y: number },
  crowd: { x: number; y: number },
  guard: { vector: { x: number; y: number }; weight: number },
  wall: { x: number; y: number },
  expansion: { vector: { x: number; y: number }; weight: number },
  wild: { vector: { x: number; y: number }; weight: number },
  creature: { vector: { x: number; y: number }; weight: number },
) {
  const food = guard.weight > 0 ? 1.1 : 1.65
  const separation = 1.05 + (1 - profile.crowdTolerance) * 0.8
  return normalize(
    attraction.x * food + social.x * profile.socialBias * 0.72 + lead.x * leadWeight(profile.movementStyle) + guard.vector.x * guard.weight + crowd.x * separation + wall.x * WALL_AVOIDANCE_WEIGHT + expansion.vector.x * expansion.weight + wild.vector.x * wild.weight + creature.vector.x * creature.weight,
    attraction.y * food + social.y * profile.socialBias * 0.72 + lead.y * leadWeight(profile.movementStyle) + guard.vector.y * guard.weight + crowd.y * separation + wall.y * WALL_AVOIDANCE_WEIGHT + expansion.vector.y * expansion.weight + wild.vector.y * wild.weight + creature.vector.y * creature.weight,
  )
}

function selectResource(node: SimulationNode, context: MovementContext) {
  let best: { resource: Resource; score: number } | undefined
  for (const resource of candidateResources(node, context)) {
    if (!context.availableResourceIds.has(resource.id)) continue
    const score = scoreResourceForNode(node, resource, context.world, context)
    if (!best || score > best.score) best = { resource, score }
  }
  return best?.resource
}

function candidateResources(node: SimulationNode, context: MovementContext) {
  const radius = Math.max(node.gene.vision, RESOURCE_SEARCH_RADIUS)
  return nearbySectors(context.world, node.x, node.y, radius).flatMap((sector) => context.resourcesBySector.get(sector.id) ?? [])
}

function socialVector(node: SimulationNode, context: MovementContext, radius: number) {
  const neighbors = candidateNodes(node, context, radius)
    .filter((item) => item.id !== node.id && item.clusterId === node.clusterId && distanceSquared(item.x, item.y, node.x, node.y) < radius ** 2)
  if (neighbors.length === 0) return { x: 0, y: 0 }
  const center = neighbors.reduce((sum, item) => ({ x: sum.x + item.x, y: sum.y + item.y }), { x: 0, y: 0 })
  return normalize(center.x / neighbors.length - node.x, center.y / neighbors.length - node.y)
}

function crowdVector(node: SimulationNode, context: MovementContext, radius: number) {
  const close = candidateNodes(node, context, radius)
    .filter((item) => item.id !== node.id && distanceSquared(item.x, item.y, node.x, node.y) < radius ** 2)
  if (close.length === 0) return { x: 0, y: 0 }
  const push = close.reduce((sum, item) => ({ x: sum.x + node.x - item.x, y: sum.y + node.y - item.y }), { x: 0, y: 0 })
  return normalize(push.x, push.y)
}

function candidateNodes(node: SimulationNode, context: MovementContext, radius: number) {
  return nearbySectors(context.world, node.x, node.y, radius).flatMap((sector) => context.nodesBySector.get(sector.id) ?? [])
}

function leadVector(node: SimulationNode, context: MovementContext) {
  const lead = context.leadByCluster.get(node.clusterId)
  if (!lead || lead.id === node.id) return { x: 0, y: 0 }
  return normalize(lead.x - node.x, lead.y - node.y)
}

function wallVector(node: SimulationNode) {
  return normalize(edgePressure(node.x, WORLD_WIDTH), edgePressure(node.y, WORLD_HEIGHT))
}

function edgePressure(value: number, max: number) {
  if (value < WALL_AVOIDANCE_MARGIN) return (WALL_AVOIDANCE_MARGIN - value) / WALL_AVOIDANCE_MARGIN
  if (value > max - WALL_AVOIDANCE_MARGIN) return -(value - (max - WALL_AVOIDANCE_MARGIN)) / WALL_AVOIDANCE_MARGIN
  return 0
}

function guardPostVector(node: SimulationNode, context: MovementContext, profile: SpeciesProfile) {
  const sector = assignedOwnedSector(node, context)
  if (!sector) return { vector: { x: 0, y: 0 }, weight: 0 }
  const point = guardPoint(node.id, sector)
  const territory = context.territoriesBySector.get(sector.id)
  const contested = Boolean(territory?.contestedBy.length)
  return { vector: normalize(point.x - node.x, point.y - node.y), weight: guardWeight(profile.movementStyle, contested) }
}

function expansionVector(node: SimulationNode, context: MovementContext, profile: SpeciesProfile) {
  const sector = expansionSector(context.world)
  if (!isExpansionActive(context.world) || context.world.ecology.expansionClusterId !== node.clusterId || !sector) return { vector: { x: 0, y: 0 }, weight: 0 }
  const cluster = context.clusterById.get(node.clusterId)
  if (!joinsExpansion(node, cluster?.leadNodeId, profile)) return { vector: { x: 0, y: 0 }, weight: 0 }
  const center = sectorCenter(sector)
  const current = sectorForPoint(context.world, node.x, node.y)
  const settled = current?.id === sector.id ? 0.38 : 1
  return { vector: normalize(center.x - node.x, center.y - node.y), weight: EXPANSION_WEIGHT * expansionJoinWeight(profile.movementStyle) * settled }
}

function expansionResourceBonus(node: SimulationNode, sector: Sector | undefined, context: MovementContext) {
  if (!sector || !isExpansionActive(context.world)) return 0
  if (context.world.ecology.expansionClusterId !== node.clusterId || context.world.ecology.expansionSectorId !== sector.id) return 0
  return 26
}

function wildVector(node: SimulationNode, context: MovementContext, profile: SpeciesProfile) {
  const point = wildAttractionPoint(context.world)
  if (!point || !isWildTargetCluster(context.world, node.clusterId)) return { vector: { x: 0, y: 0 }, weight: 0 }
  const cluster = context.clusterById.get(node.clusterId)
  if (!joinsWild(node, cluster?.leadNodeId, context.world.ecology.wildKind)) return { vector: { x: 0, y: 0 }, weight: 0 }
  return { vector: normalize(point.x - node.x, point.y - node.y), weight: WILD_WEIGHT * wildWeight(profile.movementStyle, context.world.ecology.wildKind) }
}

function wildResourceBonus(node: SimulationNode, sector: Sector | undefined, context: MovementContext) {
  if (!sector || !isWildTargetCluster(context.world, node.clusterId)) return 0
  return context.world.ecology.wildSectorId === sector.id ? 22 : 0
}

function creatureVector(node: SimulationNode, context: MovementContext) {
  const behavior = behaviorFor(context.world, node.id)
  const target = behaviorTarget(node, context)
  const scent = scentVector(node, context)
  const bond = bondVector(node, context)
  if (!behavior) return { vector: normalize(scent.x + bond.x, scent.y + bond.y), weight: 0.16 }
  const direction = target ? targetVector(node, target, behavior.drive === 'fear') : { x: 0, y: 0 }
  return { vector: normalize(direction.x + scent.x * 0.72 + bond.x * 0.34, direction.y + scent.y * 0.72 + bond.y * 0.34), weight: CREATURE_WEIGHT * behaviorWeight(behavior.drive, behavior.role, behavior.driveIntensity) }
}

function creatureResourceBonus(node: SimulationNode, sector: Sector | undefined, context: MovementContext) {
  if (!sector) return 0
  const behavior = behaviorFor(context.world, node.id)
  const memory = memoryFor(context.world, node.clusterId)
  const food = activeCreatureScent(context.world, 'food', sector.id, node.clusterId) * 0.42
  const fear = activeCreatureScent(context.world, 'fear', sector.id, node.clusterId) * -0.62
  const affinity = (memory?.sectorAffinities[sector.id] ?? 0) * 0.24
  const sanctuary = (memory?.sanctuaries[sector.id] ?? 0) * (behavior?.drive === 'rest' ? 0.42 : 0.12)
  const hunger = behavior?.drive === 'hunger' || behavior?.role === 'forager' ? 18 : 0
  return food + fear + affinity + sanctuary + hunger
}

function behaviorTarget(node: SimulationNode, context: MovementContext) {
  const behavior = behaviorFor(context.world, node.id)
  if (!behavior?.targetSectorId) return leadTarget(node, context)
  const sector = context.world.sectors.find((item) => item.id === behavior.targetSectorId)
  return sector ? sectorCenter(sector) : leadTarget(node, context)
}

function leadTarget(node: SimulationNode, context: MovementContext) {
  const behavior = behaviorFor(context.world, node.id)
  if (behavior?.drive !== 'belonging') return undefined
  const lead = context.leadByCluster.get(node.clusterId)
  return lead ? { x: lead.x, y: lead.y } : undefined
}

function targetVector(node: SimulationNode, target: { x: number; y: number }, isAvoiding: boolean) {
  const vector = normalize(target.x - node.x, target.y - node.y)
  return isAvoiding ? { x: -vector.x, y: -vector.y } : vector
}

function scentVector(node: SimulationNode, context: MovementContext) {
  const behavior = behaviorFor(context.world, node.id)
  const kind = scentKindFor(behavior?.drive)
  const trail = strongestTrail(context, kind, node.clusterId)
  if (!trail) return { x: 0, y: 0 }
  const sector = context.world.sectors.find((item) => item.id === trail.sectorId)
  if (!sector) return { x: 0, y: 0 }
  const vector = normalize(sectorCenter(sector).x - node.x, sectorCenter(sector).y - node.y)
  return kind === 'fear' ? { x: -vector.x, y: -vector.y } : vector
}

function bondVector(node: SimulationNode, context: MovementContext) {
  const bondId = behaviorFor(context.world, node.id)?.bondNodeId
  const bond = bondId ? context.world.nodes.find((item) => item.id === bondId) : undefined
  return bond ? normalize(bond.x - node.x, bond.y - node.y) : { x: 0, y: 0 }
}

function scentKindFor(drive: string | undefined) {
  if (drive === 'fear') return 'fear'
  if (drive === 'revenge' || drive === 'dominance') return 'war'
  if (drive === 'rest' || drive === 'belonging') return 'home'
  return 'food'
}

function strongestTrail(context: MovementContext, kind: string, clusterId: string) {
  return context.world.creature.scentTrails
    .filter((trail) => trail.kind === kind && trail.expiresAtTick > context.world.tickCount)
    .filter((trail) => !trail.clusterId || trail.clusterId === clusterId)
    .sort((a, b) => b.strength - a.strength)[0]
}

function behaviorWeight(drive: string, role: string, intensity: number) {
  const driveBoost = drive === 'hunger' || drive === 'fear' ? 1.25 : drive === 'revenge' || drive === 'dominance' ? 1.18 : 1
  const roleBoost = role === 'scout' || role === 'raider' || role === 'challenger' ? 1.18 : role === 'guard' || role === 'elder' ? 0.9 : 1
  return Math.max(0.18, intensity * driveBoost * roleBoost)
}

function assignedOwnedSector(node: SimulationNode, context: MovementContext) {
  const sectors = context.ownedSectorsByCluster.get(node.clusterId) ?? []
  if (sectors.length === 0) return undefined
  const contested = sectors.filter((sector) => context.territoriesBySector.get(sector.id)?.contestedBy.length)
  const candidates = contested.length > 0 ? contested : sectors
  return candidates[stableIndex(node.id, candidates.length)]
}

function nearestOwnedSector(node: SimulationNode, context: MovementContext): Sector | undefined {
  const sectors = context.ownedSectorsByCluster.get(node.clusterId) ?? []
  return sectors.reduce((best, sector) => closerSector(node, sector, best), undefined as Sector | undefined)
}

function closerSector(node: SimulationNode, sector: Sector, best?: Sector) {
  if (!best) return sector
  const current = distanceSquared(node.x, node.y, sectorCenter(sector).x, sectorCenter(sector).y)
  const previous = distanceSquared(node.x, node.y, sectorCenter(best).x, sectorCenter(best).y)
  return current < previous ? sector : best
}

function territoryProximityBonus(node: SimulationNode, resource: Resource, context: MovementContext) {
  const sector = assignedOwnedSector(node, context) ?? nearestOwnedSector(node, context)
  if (!sector) return 0
  const center = sectorCenter(sector)
  const distance = Math.sqrt(distanceSquared(resource.x, resource.y, center.x, center.y))
  return Math.max(0, 34 - distance * 0.13)
}

function leadWeight(style: string) {
  if (style === 'rally' || style === 'signal') return 0.58
  if (style === 'raid') return 0.18
  if (style === 'quiet' || style === 'peripheral') return -0.12
  return 0.12
}

function guardWeight(style: string, contested: boolean) {
  const bonus = contested ? 0.55 : 0
  if (style === 'rally' || style === 'efficient') return 0.9 + bonus
  if (style === 'signal') return 0.78 + bonus
  if (style === 'quiet') return 0.72 + bonus
  if (style === 'peripheral' || style === 'long-range') return 0.56 + bonus
  if (style === 'raid') return 0.34 + bonus
  return 0.66 + bonus
}

function expansionJoinWeight(style: string) {
  if (style === 'raid') return 1.55
  if (style === 'peripheral' || style === 'long-range') return 1.34
  if (style === 'adaptive') return 1.24
  if (style === 'signal') return 1.12
  if (style === 'rally') return 0.94
  if (style === 'efficient') return 0.72
  return 0.42
}

function joinsExpansion(node: SimulationNode, leadNodeId: string | undefined, profile: SpeciesProfile) {
  if (node.id === leadNodeId) return true
  return stableHash(node.id) % 100 < expansionJoinRate(profile.movementStyle) * 100
}

function expansionJoinRate(style: string) {
  if (style === 'raid') return 0.7
  if (style === 'peripheral' || style === 'long-range') return 0.58
  if (style === 'adaptive') return 0.52
  if (style === 'signal') return 0.46
  if (style === 'rally') return 0.36
  if (style === 'efficient') return 0.28
  return 0.14
}

function wildWeight(style: string, kind: string | undefined) {
  const styleBoost = style === 'peripheral' || style === 'long-range' ? 1.24 : style === 'raid' || style === 'adaptive' ? 1.16 : 1
  const kindBoost = kind === 'wild-migration' ? 1.34 : kind === 'leader-frenzy' ? 1.18 : kind === 'anomaly-bloom' ? 1.08 : 0.86
  return styleBoost * kindBoost
}

function joinsWild(node: SimulationNode, leadNodeId: string | undefined, kind: Parameters<typeof wildJoinRate>[0]) {
  if (node.id === leadNodeId) return true
  return stableHash(node.id) % 100 < wildJoinRate(kind) * 100
}

function guardPoint(nodeId: string, sector: Sector) {
  const hash = stableHash(nodeId)
  const offsetX = ((hash % 5) - 2) * sector.width * 0.14
  const offsetY = (((hash / 5) % 5) - 2) * sector.height * 0.14
  const center = sectorCenter(sector)
  return { x: center.x + offsetX, y: center.y + offsetY }
}

function ownedSectorMap(territories: Territory[], sectors: Map<string, Sector>) {
  const map = new Map<string, Sector[]>()
  territories.forEach((territory) => {
    const sector = sectors.get(territory.sectorId)
    if (!sector) return
    map.set(territory.ownerClusterId, [...(map.get(territory.ownerClusterId) ?? []), sector])
  })
  return map
}

function leadMap(world: WorldState) {
  const nodeById = new Map(world.nodes.map((node) => [node.id, node]))
  return new Map(world.clusters.flatMap((cluster) => {
    const lead = cluster.leadNodeId ? nodeById.get(cluster.leadNodeId) : undefined
    return lead ? [[cluster.id, lead] as const] : []
  }))
}

function primaryFoodBonus(affinity: Record<string, number>, type: string) {
  const best = Math.max(...Object.values(affinity))
  return affinity[type] === best ? 28 : 0
}

function stableIndex(value: string, size: number) {
  return stableHash(value) % Math.max(1, size)
}

function stableHash(value: string) {
  return [...value].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)
}

function wanderVector(node: SimulationNode) {
  return normalize(node.vx || 0.2, node.vy || 0.2)
}

function fallbackVector(node: SimulationNode, guard: { vector: { x: number; y: number }; weight: number }) {
  return guard.weight > 0 ? guard.vector : wanderVector(node)
}
