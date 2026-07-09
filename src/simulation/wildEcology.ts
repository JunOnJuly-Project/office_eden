import { WILD_EVENT_DURATION_TICKS } from './constants'
import { appendBudgetedResources, resourceLimitFor } from './resourceBudget'
import { enrichResource, spawnResourceForSector } from './resourceEcology'
import { chance, nextRange, pick, type Rng } from './rng'
import { sectorCenter } from './spatial'
import { awardTraitXp, contaminateTrait } from './traits'
import type { Cluster, ResourceType, Sector, SimulationNode, WildEventKind, WorldState } from './types'

export type WildEventPlan = {
  type: WildEventKind
  message: string
  sector?: Sector
  clusterId?: string
  targetClusterId?: string
}

const RESOURCE_MUTATIONS: ResourceType[] = ['dense', 'unstable', 'rare']

export function isWildActive(world: WorldState) {
  return Boolean(world.ecology.wildKind && world.ecology.wildUntilTick > world.tickCount)
}

export function wildSector(world: WorldState) {
  return world.sectors.find((sector) => sector.id === world.ecology.wildSectorId)
}

export function chooseWildEvent(world: WorldState, rng: Rng): WildEventPlan | undefined {
  const cluster = chooseWildCluster(world, rng)
  const sector = chooseWildSector(world, rng)
  if (!cluster || !sector) return undefined
  const type = wildTypeFor(world, cluster, rng)
  const target = type === 'schism' ? weakestCluster(world, cluster.id) : undefined
  return { type, clusterId: cluster.id, targetClusterId: target?.id, sector, message: wildMessage(type, cluster, sector, target) }
}

export function applyWildEvent(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  const marked = markWild(world, event)
  if (event.type === 'wild-migration') return applyMigration(marked, event, rng)
  if (event.type === 'schism') return applySchism(marked, event, rng)
  if (event.type === 'anomaly-bloom') return applyAnomalyBloom(marked, event, rng)
  if (event.type === 'resource-mutation') return applyResourceMutation(marked, event, rng)
  return applyLeaderFrenzy(marked, event, rng)
}

function applyMigration(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  if (!event.sector || !event.clusterId) return world
  const { clusterId, sector } = event
  const nodes = world.nodes.map((node) => shouldWildMove(node, clusterId, rng, 0.26) ? moveIntoSector(node, sector, rng) : node)
  const clusters = awardWildTrait(world, clusterId, 'Nomad Memory', 38)
  return { ...world, nodes, clusters }
}

function applySchism(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  const source = world.clusters.find((cluster) => cluster.id === event.clusterId)
  const target = world.clusters.find((cluster) => cluster.id === event.targetClusterId)
  if (!source || !target) return world
  const nodes = world.nodes.map((node) => shouldSchism(node, source, rng) ? convertNode(node, target) : node)
  const clusters = world.clusters.map((cluster) => cluster.id === source.id ? contaminateTrait(cluster, 'Fractured Lineage', 44) : cluster.id === target.id ? awardTraitXp(cluster, 'Splinter Pact', 34, 'absorbed') : cluster)
  return { ...world, nodes, clusters }
}

function applyAnomalyBloom(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  if (!event.sector) return world
  const { sector } = event
  const resources = appendBudgetedResources(mutateSectorResources(world, sector, rng), anomalyResources(sector, rng, world.tickCount), resourceLimitFor(world))
  const nodes = world.nodes.map((node) => containsNode(sector, node) && chance(rng, 0.18) ? markVariant(node, world.tickCount) : node)
  const clusters = event.clusterId ? awardWildTrait(world, event.clusterId, 'Anomaly Sense', 36) : world.clusters
  return { ...world, nodes, resources, clusters }
}

function applyResourceMutation(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  if (!event.sector) return world
  const resources = mutateSectorResources(world, event.sector, rng)
  const clusters = event.clusterId ? awardWildTrait(world, event.clusterId, 'Resource Heresy', 32) : world.clusters
  return { ...world, resources, clusters }
}

function applyLeaderFrenzy(world: WorldState, event: WildEventPlan, rng: Rng): WorldState {
  const cluster = world.clusters.find((item) => item.id === event.clusterId)
  if (!cluster?.leadNodeId) return world
  const nodes = world.nodes.map((node) => node.id === cluster.leadNodeId ? frenzyLead(node, rng) : shouldWildMove(node, cluster.id, rng, 0.18) ? rallyNode(node) : node)
  return { ...world, nodes, clusters: awardWildTrait(world, cluster.id, 'Frenzy Crown', 42) }
}

function markWild(world: WorldState, event: WildEventPlan): WorldState {
  return {
    ...world,
    ecology: {
      ...world.ecology,
      wildKind: event.type,
      wildClusterId: event.clusterId,
      wildTargetClusterId: event.targetClusterId,
      wildSectorId: event.sector?.id,
      wildUntilTick: world.tickCount + WILD_EVENT_DURATION_TICKS,
      lastWildTick: world.tickCount,
    },
  }
}

function chooseWildCluster(world: WorldState, rng: Rng) {
  const active = world.clusters.filter((cluster) => cluster.population > 0)
  return [...active].sort((a, b) => wildClusterScore(world, b, rng) - wildClusterScore(world, a, rng))[0]
}

function chooseWildSector(world: WorldState, rng: Rng) {
  const risky = world.sectors.filter((sector) => sector.ambientRisk > 0.16 || sector.resourceDensity > 1.2 || sector.nodeDensity > 1.4)
  return pick(risky.length > 0 ? risky : world.sectors, rng)
}

function wildTypeFor(world: WorldState, cluster: Cluster, rng: Rng): WildEventKind {
  const choices: WildEventKind[] = ['wild-migration', 'anomaly-bloom', 'resource-mutation', 'leader-frenzy']
  if (cluster.population > 18 && weakestCluster(world, cluster.id)) choices.push('schism', 'schism')
  if (world.metrics.resourcePressure > 52) choices.push('wild-migration', 'resource-mutation')
  if (cluster.variantLineages.length > 0) choices.push('anomaly-bloom', 'leader-frenzy')
  return pick(choices, rng)
}

function wildClusterScore(world: WorldState, cluster: Cluster, rng: Rng) {
  return cluster.population * 0.4 + cluster.speciesMomentum * 0.2 + cluster.variantLineages.length * 12 + world.metrics.resourcePressure * 0.18 + rng() * 30
}

function mutateSectorResources(world: WorldState, sector: Sector, rng: Rng) {
  return world.resources.map((resource) => containsResource(sector, resource) && chance(rng, 0.58) ? enrichResource(resource, pick(RESOURCE_MUTATIONS, rng)) : resource)
}

function anomalyResources(sector: Sector, rng: Rng, tick: number) {
  return Array.from({ length: 5 }, (_, index) => spawnResourceForSector(sector, rng, `WA-${tick}-${index}`))
}

function shouldWildMove(node: SimulationNode, clusterId: string, rng: Rng, rate: number) {
  return node.clusterId === clusterId && chance(rng, rate + node.gene.curiosity * 0.08 + node.gene.volatility * 0.05)
}

function shouldSchism(node: SimulationNode, source: Cluster, rng: Rng) {
  return node.clusterId === source.id && node.id !== source.leadNodeId && chance(rng, 0.14 + node.gene.curiosity * 0.08)
}

function moveIntoSector(node: SimulationNode, sector: Sector, rng: Rng): SimulationNode {
  return { ...node, x: nextRange(rng, sector.x + 3, sector.x + sector.width - 3), y: nextRange(rng, sector.y + 3, sector.y + sector.height - 3), state: 'avoid', energy: Math.max(12, node.energy - 6) }
}

function convertNode(node: SimulationNode, target: Cluster): SimulationNode {
  return { ...node, clusterId: target.id, color: target.color, state: 'avoid', energy: Math.max(18, node.energy * 0.76), lastSpawnTick: node.lastSpawnTick + 80 }
}

function markVariant(node: SimulationNode, tick: number): SimulationNode {
  return { ...node, isVariant: true, leadership: Math.min(1, node.leadership + 0.18), influenceRadius: node.influenceRadius + 8, variantProfile: node.variantProfile ?? { id: `W-${tick}-${node.id}`, kind: 'sector-induced', label: 'Wild Anomaly', traitIds: ['Anomaly Sense'], intensity: 0.3, assimilationRate: 0.24 } }
}

function frenzyLead(node: SimulationNode, rng: Rng): SimulationNode {
  return { ...node, energy: Math.min(150, node.energy + 26), leadership: Math.min(1, node.leadership + 0.22), influenceRadius: node.influenceRadius + 18, vx: nextRange(rng, -0.8, 0.8), vy: nextRange(rng, -0.8, 0.8), state: 'group' }
}

function rallyNode(node: SimulationNode): SimulationNode {
  return { ...node, state: 'group', energy: Math.max(10, node.energy - 3), gene: { ...node.gene, aggression: Math.min(0.95, node.gene.aggression + 0.04) } }
}

function awardWildTrait(world: WorldState, clusterId: string, label: string, xp: number) {
  return world.clusters.map((cluster) => cluster.id === clusterId ? awardTraitXp(cluster, label, xp, 'learned') : cluster)
}

function weakestCluster(world: WorldState, excludedId: string) {
  return world.clusters.filter((cluster) => cluster.id !== excludedId && cluster.population > 0).sort((a, b) => a.population - b.population)[0]
}

function wildMessage(type: WildEventKind, cluster: Cluster, sector: Sector, target?: Cluster) {
  if (type === 'schism') return `Schism scattered Cluster ${cluster.code}; splinters drifted toward Cluster ${target?.code ?? '-'}.`
  if (type === 'wild-migration') return `Wild migration pulled Cluster ${cluster.code} toward ${sector.name}.`
  if (type === 'anomaly-bloom') return `Anomaly bloom opened in ${sector.name}; Cluster ${cluster.code} absorbed strange signals.`
  if (type === 'resource-mutation') return `Resource mutation rewrote the food pattern around ${sector.name}.`
  return `Leader frenzy surged through Cluster ${cluster.code}.`
}

function containsNode(sector: Sector, node: SimulationNode) {
  return node.x >= sector.x && node.x <= sector.x + sector.width && node.y >= sector.y && node.y <= sector.y + sector.height
}

function containsResource(sector: Sector, resource: { x: number; y: number }) {
  return resource.x >= sector.x && resource.x <= sector.x + sector.width && resource.y >= sector.y && resource.y <= sector.y + sector.height
}

export function wildAttractionPoint(world: WorldState) {
  const sector = wildSector(world)
  return sector ? sectorCenter(sector) : undefined
}

export function isWildTargetCluster(world: WorldState, clusterId: string) {
  return isWildActive(world) && world.ecology.wildClusterId === clusterId
}

export function wildJoinRate(kind: WildEventKind | undefined) {
  if (kind === 'wild-migration') return 0.52
  if (kind === 'leader-frenzy') return 0.42
  if (kind === 'anomaly-bloom') return 0.34
  if (kind === 'resource-mutation') return 0.24
  return 0.18
}
