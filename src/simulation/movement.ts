import { distanceSquared, normalize } from './geometry'
import { getSpeciesProfile } from './species'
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
  const vector = normalize(
    attraction.x * 1.8 + social.x * profile.socialBias + lead.x * leadWeight(profile.movementStyle) + crowd.x,
    attraction.y * 1.8 + social.y * profile.socialBias + lead.y * leadWeight(profile.movementStyle) + crowd.y,
  )
  return { vector, target }
}

export function scoreResourceForNode(node: SimulationNode, resource: Resource, world: WorldState) {
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const profile = getSpeciesProfile(cluster?.speciesId ?? '')
  const sector = sectorFor(world, resource.x, resource.y)
  const distance = Math.sqrt(distanceSquared(node.x, node.y, resource.x, resource.y))
  if (distance > Math.max(node.gene.vision, resource.signalRadius || 0)) return -Infinity
  const affinity = profile.resourceAffinity[resource.type] * 50
  const sectorBonus = sector && profile.sectorAffinity.includes(sector.id) ? 24 : 0
  const territory = sector ? territoryForSector(world, sector.id) : undefined
  const territoryBonus = territory?.ownerClusterId === node.clusterId ? 28 : territory ? -12 : 0
  const riskPenalty = (resource.volatilityRisk || 0) * (1 - profile.riskTolerance) * 30
  const nutrition = resource.nutrition || resource.amount
  return affinity + sectorBonus + territoryBonus + nutrition * 0.5 - distance * 0.45 - riskPenalty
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

function sectorFor(world: WorldState, x: number, y: number): Sector | undefined {
  return world.sectors.find((sector) => x >= sector.x && x <= sector.x + sector.width && y >= sector.y && y <= sector.y + sector.height)
}

function wanderVector(node: SimulationNode) {
  return normalize(node.vx || 0.2, node.vy || 0.2)
}
