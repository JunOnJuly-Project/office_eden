import { ARCHIVE_LIMIT } from './constants'
import type { DailySummary, Records, WorldState } from './types'

export function updateRecords(world: WorldState): Records {
  return {
    ...world.records,
    longestActiveNode: longestNode(world),
    quietChampion: quietChampion(world),
    mostResilientCluster: resilientCluster(world),
  }
}

export function createDailySummary(world: WorldState): DailySummary {
  const stabilityHistory = [world.metrics.stability]
  return {
    id: `D-${Date.now()}`,
    createdAt: Date.now(),
    peakNodes: Math.max(world.metrics.nodeCount, world.records.dailySummaries[0]?.peakNodes ?? 0),
    activeClusters: world.metrics.clusterCount,
    averageStability: Math.round(average(stabilityHistory)),
    majorEvents: world.logs.filter((log) => log.type !== 'system').length,
    longestActiveNode: world.records.longestActiveNode?.nodeId,
    quietChampion: world.records.quietChampion?.clusterCode,
  }
}

export function appendDailySummary(world: WorldState): WorldState {
  const dailySummaries = [createDailySummary(world), ...world.records.dailySummaries].slice(0, ARCHIVE_LIMIT)
  return { ...world, records: { ...world.records, dailySummaries } }
}

function longestNode(world: WorldState) {
  const current = [...world.nodes].sort((a, b) => b.age - a.age)[0]
  const previous = world.records.longestActiveNode
  if (!current) return previous
  if (!previous || current.age > previous.age) return { nodeId: current.id, age: current.age }
  return previous
}

function quietChampion(world: WorldState) {
  const quiet = world.clusters
    .filter((cluster) => (cluster.traitStates ?? []).some((trait) => trait.label === 'Ghosting' || trait.label === 'Silent Pressure'))
    .sort((a, b) => b.peakPopulation - a.peakPopulation)[0]
  if (!quiet) return world.records.quietChampion
  return { clusterCode: quiet.code, cycles: world.clock.cycle }
}

function resilientCluster(world: WorldState) {
  const recoveryLogs = world.logs.filter((log) => log.type === 'recovery-window').length
  const leader = [...world.clusters].sort((a, b) => b.population - a.population)[0]
  if (!leader || recoveryLogs === 0) return world.records.mostResilientCluster
  return { clusterCode: leader.code, recoveries: recoveryLogs }
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
