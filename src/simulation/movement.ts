import { distanceSquared, normalize } from './geometry'
import { getSpeciesProfile } from './species'
import { sectorCenter, sectorForPoint } from './spatial'
import { territoryForSector } from './territory'
import type { Resource, Sector, SimulationNode, WorldState } from './types'

export type MovementDecision = {
  vector: { x: number; y: number }
  target?: Resource
}

export function decideMovement(node: SimulationNode, world: WorldState, resources: Resource[]): MovementDecision {
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const target = selectResource(node, world, resources)
  const attraction = target ? normalize(target.x - node.x, target.y - node.y) : wanderVector(node)
  const social = socialVector(node, world, profile.cohesionRadius)
  const lead = leadVector(node, world)
  const crowd = crowdVector(node, world, profile.separationRadius)
  const home = homeTerritoryVector(node, world)
  const vector = normalize(
    attraction.x * 1.65 + social.x * profile.socialBias + lead.x * leadWeight(profile.movementStyle) + home.x * homeWeight(profile.movementStyle) + crowd.x,
    attraction.y * 1.65 + social.y * profile.socialBias + lead.y * leadWeight(profile.movementStyle) + home.y * homeWeight(profile.movementStyle) + crowd.y,
  )
  return { vector, target }
}

export function scoreResourceForNode(node: SimulationNode, resource: Resource, world: WorldState) {
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const sector = sectorForPoint(world, resource.x, resource.y)
  const distance = Math.sqrt(distanceSquared(node.x, node.y, resource.x, resource.y))
  if (distance > Math.max(node.gene.vision, resource.signalRadius || 0)) return -Infinity
  const affinity = profile.resourceAffinity[resource.type] * 72 + primaryFoodBonus(profile.resourceAffinity, resource.type)
  const sectorBonus = sector && profile.sectorAffinity.includes(sector.id) ? 24 : 0
  const territory = sector ? territoryForSector(world, sector.id) : undefined
  const territoryBonus = territory?.ownerClusterId === node.clusterId ? 40 : territory ? -14 : 0
  const homeBonus = territoryProximityBonus(node, resource, world)
  const riskPenalty = (resource.volatilityRisk || 0) * (1 - profile.riskTolerance) * 30
  const nutrition = resource.nutrition || resource.amount
  return affinity + sectorBonus + territoryBonus + homeBonus + nutrition * 0.45 - distance * 0.42 - riskPenalty
}

function selectResource(node: SimulationNode, world: WorldState, resources: Resource[]) {
  return resources
    .map((resource) => ({ resource, score: scoreResourceForNode(node, resource, world) }))
    .sort((a, b) => b.score - a.score)[0]?.resource
}

function socialVector(node: SimulationNode, world: WorldState, radius: number) {
  const neighbors = world.nodes.filter((item) => item.id !== node.id && item.clusterId === node.clusterId && distanceSquared(item.x, item.y, node.x, node.y) < radius ** 2)
  if (neighbors.length === 0) return { x: 0, y: 0 }
  const center = neighbors.reduce((sum, item) => ({ x: sum.x + item.x, y: sum.y + item.y }), { x: 0, y: 0 })
  return normalize(center.x / neighbors.length - node.x, center.y / neighbors.length - node.y)
}

function crowdVector(node: SimulationNode, world: WorldState, radius: number) {
  const close = world.nodes.filter((item) => item.id !== node.id && distanceSquared(item.x, item.y, node.x, node.y) < radius ** 2)
  if (close.length === 0) return { x: 0, y: 0 }
  const push = close.reduce((sum, item) => ({ x: sum.x + node.x - item.x, y: sum.y + node.y - item.y }), { x: 0, y: 0 })
  return normalize(push.x, push.y)
}

function leadVector(node: SimulationNode, world: WorldState) {
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const lead = world.nodes.find((item) => item.id === cluster?.leadNodeId)
  if (!lead || lead.id === node.id) return { x: 0, y: 0 }
  return normalize(lead.x - node.x, lead.y - node.y)
}

function leadWeight(style: string) {
  if (style === 'rally' || style === 'signal') return 0.9
  if (style === 'raid') return 0.35
  if (style === 'quiet' || style === 'peripheral') return -0.25
  return 0.2
}

function homeWeight(style: string) {
  if (style === 'rally' || style === 'efficient') return 0.55
  if (style === 'raid') return 0.22
  if (style === 'peripheral' || style === 'quiet') return 0.35
  return 0.42
}

function homeTerritoryVector(node: SimulationNode, world: WorldState) {
  const sector = nearestOwnedSector(node, world)
  if (!sector) return { x: 0, y: 0 }
  const center = sectorCenter(sector)
  return normalize(center.x - node.x, center.y - node.y)
}

function territoryProximityBonus(node: SimulationNode, resource: Resource, world: WorldState) {
  const sector = nearestOwnedSector(node, world)
  if (!sector) return 0
  const center = sectorCenter(sector)
  const distance = Math.sqrt(distanceSquared(resource.x, resource.y, center.x, center.y))
  return Math.max(0, 26 - distance * 0.12)
}

function nearestOwnedSector(node: SimulationNode, world: WorldState): Sector | undefined {
  return world.territories
    .filter((territory) => territory.ownerClusterId === node.clusterId)
    .map((territory) => world.sectors.find((sector) => sector.id === territory.sectorId))
    .filter(Boolean)
    .sort((a, b) => distanceSquared(node.x, node.y, sectorCenter(a!).x, sectorCenter(a!).y) - distanceSquared(node.x, node.y, sectorCenter(b!).x, sectorCenter(b!).y))[0]
}

function primaryFoodBonus(affinity: Record<string, number>, type: string) {
  const best = Math.max(...Object.values(affinity))
  return affinity[type] === best ? 28 : 0
}

function wanderVector(node: SimulationNode) {
  return normalize(node.vx || 0.2, node.vy || 0.2)
}
