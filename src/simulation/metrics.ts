import type { Cluster, Metrics, Sector, SimulationNode, WorldState } from './types'

export function calculateMetrics(world: WorldState, terminated: number, replicated: number): Metrics {
  const activeClusters = world.clusters.filter((cluster) => cluster.population > 0)
  const resourceTotal = totalResource(world)
  const dominance = calculateDominance(world.nodes, activeClusters)
  const resourcePressure = pressure(world.nodes.length, resourceTotal)
  const observedNodes = world.nodes.length + terminated
  const terminationRate = rate(terminated, observedNodes)
  const replicationRate = rate(replicated, observedNodes)
  const stability = stabilityIndex(resourcePressure, terminationRate, dominance, activeClusters.length)

  return {
    nodeCount: world.nodes.length,
    clusterCount: activeClusters.length,
    resourceTotal: Math.round(resourceTotal),
    stability,
    resourcePressure,
    terminationRate,
    replicationRate,
    dominance,
    load: loadFrom(world.nodes.length, resourcePressure),
  }
}

export function refreshClusters(world: WorldState): Cluster[] {
  return world.clusters.map((cluster) => {
    const nodes = world.nodes.filter((node) => node.clusterId === cluster.id)
    const peakPopulation = Math.max(cluster.peakPopulation, nodes.length)
    return { ...cluster, population: nodes.length, peakPopulation, traits: traitsFor(cluster, nodes) }
  })
}

export function refreshSectors(world: WorldState): Sector[] {
  return world.sectors.map((sector) => {
    const nodes = world.nodes.filter((node) => contains(sector, node.x, node.y))
    const resources = world.resources.filter((resource) => contains(sector, resource.x, resource.y))
    const nodeDensity = nodes.length / 80
    const resourceDensity = resources.length / 50
    const stability = Math.max(0, 100 - nodeDensity * 18 + resourceDensity * 8)
    return { ...sector, nodeDensity, resourceDensity, stability, anomalyRisk: 100 - stability }
  })
}

function totalResource(world: WorldState) {
  return world.resources.reduce((sum, resource) => sum + resource.amount, 0)
}

function calculateDominance(nodes: SimulationNode[], clusters: Cluster[]) {
  if (nodes.length === 0) return 0
  const largest = clusters.reduce((max, cluster) => Math.max(max, cluster.population), 0)
  return Math.round((largest / nodes.length) * 100)
}

function pressure(nodeCount: number, resourceTotal: number) {
  const demand = Math.max(1, nodeCount * 13)
  return Math.max(0, Math.min(100, Math.round((1 - resourceTotal / demand) * 100)))
}

function rate(count: number, total: number) {
  return total === 0 ? 0 : Math.min(100, Math.round((count / total) * 100))
}

function stabilityIndex(pressureValue: number, terminationRate: number, dominance: number, clusterCount: number) {
  const diversityBonus = Math.min(18, clusterCount * 2.5)
  return Math.round(Math.max(0, Math.min(100, 100 - pressureValue * 0.34 - terminationRate * 1.2 - dominance * 0.18 + diversityBonus)))
}

function loadFrom(nodeCount: number, pressureValue: number) {
  if (nodeCount > 360 || pressureValue > 78) return 'Overload'
  if (nodeCount > 260 || pressureValue > 56) return 'High'
  if (nodeCount > 130 || pressureValue > 32) return 'Medium'
  return 'Low'
}

function traitsFor(cluster: Cluster, nodes: SimulationNode[]) {
  const traits = new Set(cluster.traits)
  if (nodes.length > 0 && average(nodes.map((node) => node.gene.efficiency)) > 0.76) traits.add('Efficient')
  if (nodes.length > 0 && average(nodes.map((node) => node.gene.volatility)) > 0.58) traits.add('Volatile')
  if (cluster.peakPopulation > 80 && nodes.length > 30) traits.add('Stable')
  if (cluster.peakPopulation > 12 && nodes.length < 18) traits.add('Quiet')
  return Array.from(traits)
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function contains(sector: Sector, x: number, y: number) {
  return x >= sector.x && x <= sector.x + sector.width && y >= sector.y && y <= sector.y + sector.height
}
