import { chance, type Rng } from './rng'
import { getSpeciesProfile } from './species'
import { awardTraitXp, contaminateTrait, fuseTraits } from './traits'
import type { ActivityLogEntry, EventType, InteractionOutcome, Sector, SimulationNode, WorldState } from './types'

export function resolveInteractions(world: WorldState, rng: Rng): WorldState {
  const outcomes = collectOutcomes(world, rng)
  if (outcomes.length === 0) return world
  const clusters = world.clusters.map((cluster) => {
    const related = outcomes.filter((outcome) => outcome.sourceClusterId === cluster.id || outcome.targetClusterId === cluster.id)
    return related.reduce((next, outcome) => applyOutcome(next, outcome), cluster)
  })
  const newLogs: ActivityLogEntry[] = outcomes.slice(0, 2).map(toLog)
  const logs = [...newLogs, ...world.logs]
  return { ...world, clusters, logs }
}

function collectOutcomes(world: WorldState, rng: Rng): InteractionOutcome[] {
  const outcomes: InteractionOutcome[] = []
  for (const sector of world.sectors) {
    const groups = clustersInSector(world, sector)
    if (groups.length < 2) continue
    const [first, second] = groups
    const source = world.clusters.find((cluster) => cluster.id === first.clusterId)
    const target = world.clusters.find((cluster) => cluster.id === second.clusterId)
    if (!source || !target) continue
    const sourceProfile = getSpeciesProfile(source.speciesId)
    const targetProfile = getSpeciesProfile(target.speciesId)
    const pressure = world.metrics.resourcePressure / 100
    if (chance(rng, sourceProfile.conflictBias * pressure * 0.08)) {
      outcomes.push({ type: 'raid', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.conflictBias, traitIds: ['Resource Snatching'] })
    } else if (chance(rng, sourceProfile.allianceBias * targetProfile.allianceBias * 0.03)) {
      outcomes.push({ type: 'alliance', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.allianceBias, traitIds: ['Shared Routing'] })
    } else if (chance(rng, sourceProfile.mutationBias * sourceProfile.conflictBias * 0.025)) {
      outcomes.push({ type: 'absorption', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.mutationBias, traitIds: ['Pattern Graft'] })
    }
  }
  return outcomes
}

function applyOutcome(cluster: WorldState['clusters'][number], outcome: InteractionOutcome) {
  if (outcome.type === 'raid' && cluster.id === outcome.sourceClusterId) {
    return awardTraitXp(cluster, 'Resource Snatching', 22, 'learned')
  }
  if (outcome.type === 'raid' && cluster.id === outcome.targetClusterId) {
    return contaminateTrait(cluster, 'Crisis Memory', 8)
  }
  if (outcome.type === 'alliance') {
    return fuseTraits(awardTraitXp(cluster, 'Shared Routing', 18, 'allied'), 'Shared Routing', 'Rallying', 'Coordinated Rally')
  }
  if (outcome.type === 'absorption' && cluster.id === outcome.sourceClusterId) {
    return awardTraitXp(cluster, 'Pattern Graft', 28, 'absorbed')
  }
  if (outcome.type === 'absorption' && cluster.id === outcome.targetClusterId) {
    return contaminateTrait(cluster, 'Fractured Lineage', 18)
  }
  return cluster
}

function clustersInSector(world: WorldState, sector: Sector) {
  const counts = new Map<string, number>()
  world.nodes.filter((node) => contains(sector, node)).forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  return [...counts.entries()].map(([clusterId, count]) => ({ clusterId, count })).filter((group) => group.count >= 2).sort((a, b) => b.count - a.count)
}

function contains(sector: Sector, node: SimulationNode) {
  return node.x >= sector.x && node.x <= sector.x + sector.width && node.y >= sector.y && node.y <= sector.y + sector.height
}

function toLog(outcome: InteractionOutcome) {
  const at = Date.now()
  const type: EventType = outcome.type === 'raid' ? 'raid-detected' : outcome.type === 'alliance' ? 'alliance-formed' : 'absorption-detected'
  const phrase = outcome.type === 'raid' ? 'Resource raid corridor opened.' : outcome.type === 'alliance' ? 'Alliance drift detected.' : 'Trait absorption signature recorded.'
  return { id: `L-${at}-${type}-${outcome.sourceClusterId}`, at, type, message: phrase } satisfies ActivityLogEntry
}
