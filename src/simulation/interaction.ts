import { chance, pick, type Rng } from './rng'
import { getSpeciesProfile } from './species'
import { indexNodesBySector } from './spatial'
import { awardTraitXp, contaminateTrait, fuseTraits } from './traits'
import type { ActivityLogEntry, Cluster, ClusterRelation, EventType, InteractionOutcome, Sector, SimulationNode, WorldState } from './types'

const MAX_INTERACTION_OUTCOMES = 4

export function resolveInteractions(world: WorldState, rng: Rng): WorldState {
  const outcomes = collectOutcomes(world, rng)
  if (outcomes.length === 0) return world
  const nodes = applyNodeOutcomes(world, outcomes, rng)
  const clusters = world.clusters.map((cluster) => {
    const related = outcomes.filter((outcome) => outcome.sourceClusterId === cluster.id || outcome.targetClusterId === cluster.id)
    return related.reduce((next, outcome) => applyOutcome(next, outcome), cluster)
  })
  const logs = [...outcomes.slice(0, 2).map(toLog), ...world.logs]
  return { ...world, nodes, clusters, logs }
}

function collectOutcomes(world: WorldState, rng: Rng): InteractionOutcome[] {
  const outcomes: InteractionOutcome[] = []
  const nodeIndex = indexNodesBySector(world)

  for (const sector of world.sectors) {
    if (outcomes.length >= MAX_INTERACTION_OUTCOMES) break
    const groups = clustersInSector(nodeIndex.get(sector.id) ?? [])
    const outcome = groupOutcome(world, sector, groups, rng)
    if (outcome) outcomes.push(outcome)
  }
  return outcomes
}

function groupOutcome(
  world: WorldState,
  sector: Sector,
  groups: Array<{ clusterId: string; count: number }>,
  rng: Rng,
) {
  if (groups.length < 2) return undefined
  const [first, second] = groups
  const source = world.clusters.find((cluster) => cluster.id === first.clusterId)
  const target = world.clusters.find((cluster) => cluster.id === second.clusterId)
  if (!source || !target) return undefined
  return interactionFor(world, sector, source, target, rng)
}

function interactionFor(world: WorldState, sector: Sector, source: Cluster, target: Cluster, rng: Rng) {
  const sourceProfile = getSpeciesProfile(source.speciesId)
  const targetProfile = getSpeciesProfile(target.speciesId)
  const pressure = world.metrics.resourcePressure / 100
  if (chance(rng, sourceProfile.conflictBias * pressure * 0.08)) {
    return { type: 'raid', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.conflictBias, traitIds: ['Resource Snatching'] } satisfies InteractionOutcome
  }
  if (chance(rng, sourceProfile.allianceBias * targetProfile.allianceBias * 0.03)) {
    return { type: 'alliance', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.allianceBias, traitIds: ['Shared Routing'] } satisfies InteractionOutcome
  }
  if (chance(rng, sourceProfile.mutationBias * sourceProfile.conflictBias * 0.025)) {
    return { type: 'absorption', sourceClusterId: source.id, targetClusterId: target.id, sectorId: sector.id, intensity: sourceProfile.mutationBias, traitIds: ['Pattern Graft'] } satisfies InteractionOutcome
  }
  return undefined
}

function applyOutcome(cluster: Cluster, outcome: InteractionOutcome) {
  const withTrait = applyTraitOutcome(cluster, outcome)
  return updateRelation(withTrait, outcome)
}

function applyTraitOutcome(cluster: Cluster, outcome: InteractionOutcome) {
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

function updateRelation(cluster: Cluster, outcome: InteractionOutcome) {
  const peerId = cluster.id === outcome.sourceClusterId ? outcome.targetClusterId : outcome.sourceClusterId
  if (cluster.id !== outcome.sourceClusterId && cluster.id !== outcome.targetClusterId) return cluster
  const delta = relationDelta(outcome, cluster.id === outcome.sourceClusterId)
  return { ...cluster, relations: upsertRelation(cluster.relations, peerId, delta) }
}

function relationDelta(outcome: InteractionOutcome, isSource: boolean) {
  if (outcome.type === 'alliance') return { affinity: 5, trust: 8, pressure: -4, pact: 'buffer-zone' as const }
  if (outcome.type === 'absorption') return isSource ? { affinity: -4, trust: -5, pressure: 9 } : { affinity: -8, trust: -10, pressure: 14 }
  return isSource ? { affinity: -5, trust: -7, pressure: 12 } : { affinity: -8, trust: -9, pressure: 10 }
}

function upsertRelation(
  relations: ClusterRelation[],
  peerId: string,
  delta: { affinity: number; trust: number; pressure: number; pact?: ClusterRelation['pact'] },
) {
  const current = relations.find((relation) => relation.clusterId === peerId) ?? { clusterId: peerId, affinity: 0, trust: 0, pressure: 0 }
  const next = {
    ...current,
    affinity: clampRelation(current.affinity + delta.affinity),
    trust: clampRelation(current.trust + delta.trust),
    pressure: clampRelation(current.pressure + delta.pressure),
    pact: delta.pact ?? current.pact,
  }
  return [...relations.filter((relation) => relation.clusterId !== peerId), next]
}

function applyNodeOutcomes(world: WorldState, outcomes: InteractionOutcome[], rng: Rng): SimulationNode[] {
  return outcomes.reduce((nodes, outcome) => applyNodeOutcome(world, nodes, outcome, rng), world.nodes)
}

function applyNodeOutcome(world: WorldState, nodes: SimulationNode[], outcome: InteractionOutcome, rng: Rng): SimulationNode[] {
  if (outcome.type === 'absorption') return absorbNode(world, nodes, outcome, rng)
  return nodes.map((node) => adjustNode(world, node, outcome))
}

function adjustNode(world: WorldState, node: SimulationNode, outcome: InteractionOutcome): SimulationNode {
  if (!isInOutcomeSector(world, node, outcome)) return node
  if (outcome.type === 'alliance' && isParticipant(node, outcome)) return { ...node, energy: Math.min(150, node.energy + outcome.intensity * 3), state: 'group' as const }
  if (outcome.type === 'raid' && node.clusterId === outcome.sourceClusterId) return { ...node, energy: Math.min(150, node.energy + outcome.intensity * 4), state: 'seek' as const }
  if (outcome.type === 'raid' && node.clusterId === outcome.targetClusterId) return { ...node, energy: node.energy - outcome.intensity * 5, state: 'avoid' as const }
  return node
}

function absorbNode(world: WorldState, nodes: SimulationNode[], outcome: InteractionOutcome, rng: Rng): SimulationNode[] {
  const source = world.clusters.find((cluster) => cluster.id === outcome.sourceClusterId)
  const candidates = nodes.filter((node) => canBeAbsorbed(world, node, outcome))
  const selected = candidates.length > 0 ? pick(candidates, rng) : undefined
  return nodes.map((node) => {
    if (selected && node.id === selected.id && source) return absorbedNode(node, source, outcome)
    return adjustNode(world, node, outcome)
  })
}

function absorbedNode(node: SimulationNode, source: Cluster, outcome: InteractionOutcome) {
  return {
    ...node,
    clusterId: source.id,
    color: source.color,
    energy: Math.max(18, node.energy * (0.72 + outcome.intensity * 0.08)),
    state: 'avoid' as const,
    leadership: Math.min(1, node.leadership + outcome.intensity * 0.04),
  }
}

function canBeAbsorbed(world: WorldState, node: SimulationNode, outcome: InteractionOutcome) {
  if (node.clusterId !== outcome.targetClusterId) return false
  if (!isInOutcomeSector(world, node, outcome)) return false
  return !world.clusters.some((cluster) => cluster.leadNodeId === node.id)
}

function isParticipant(node: SimulationNode, outcome: InteractionOutcome) {
  return node.clusterId === outcome.sourceClusterId || node.clusterId === outcome.targetClusterId
}

function clustersInSector(nodes: SimulationNode[]) {
  const counts = new Map<string, number>()
  nodes.forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  return [...counts.entries()].map(([clusterId, count]) => ({ clusterId, count })).filter((group) => group.count >= 2).sort((a, b) => b.count - a.count)
}

function isInOutcomeSector(world: WorldState, node: SimulationNode, outcome: InteractionOutcome) {
  const sector = world.sectors.find((item) => item.id === outcome.sectorId)
  return sector ? contains(sector, node) : false
}

function contains(sector: Sector, node: SimulationNode) {
  return node.x >= sector.x && node.x <= sector.x + sector.width && node.y >= sector.y && node.y <= sector.y + sector.height
}

function clampRelation(value: number) {
  return Math.max(-100, Math.min(100, value))
}

function toLog(outcome: InteractionOutcome) {
  const at = Date.now()
  const type: EventType = outcome.type === 'raid' ? 'raid-detected' : outcome.type === 'alliance' ? 'alliance-formed' : 'absorption-detected'
  const phrase = outcome.type === 'raid' ? 'Resource raid corridor opened.' : outcome.type === 'alliance' ? 'Alliance drift detected.' : 'Trait absorption signature recorded.'
  return { id: `L-${at}-${type}-${outcome.sourceClusterId}`, at, type, message: phrase } satisfies ActivityLogEntry
}
