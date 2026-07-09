import { climateStateForWorld } from './climate'
import { chance, pick, type Rng } from './rng'
import { getSpeciesProfile } from './species'
import { awardTraitXp } from './traits'
import type { Cluster, MutationKind, MutationProfile, SimulationNode, WorldState } from './types'

const MUTATION_BRANCHES: Array<{ kind: MutationKind; label: string; traitIds: string[]; intensity: number }> = [
  { kind: 'spontaneous', label: 'Wide Signal', traitIds: ['Wide Signal'], intensity: 0.22 },
  { kind: 'resource-induced', label: 'Unstable Metabolism', traitIds: ['Unstable Hunger'], intensity: 0.42 },
  { kind: 'resource-induced', label: 'Rare Signal Tuning', traitIds: ['Rare Tuning'], intensity: 0.34 },
  { kind: 'sector-induced', label: 'Sector Memory', traitIds: ['Peripheral Lineage'], intensity: 0.26 },
  { kind: 'leader-induced', label: 'Leader Tracking', traitIds: ['Leader Loyalty'], intensity: 0.3 },
  { kind: 'absorption-induced', label: 'Pattern Graft', traitIds: ['Pattern Graft'], intensity: 0.48 },
  { kind: 'alliance-induced', label: 'Shared Routing', traitIds: ['Shared Routing'], intensity: 0.26 },
  { kind: 'crisis-induced', label: 'Fractured Lineage', traitIds: ['Fractured Lineage'], intensity: 0.44 },
]

export function applyMutations(world: WorldState, rng: Rng): WorldState {
  let logs = world.logs
  const nodes = world.nodes.map((node) => {
    if (node.isVariant || !shouldMutate(node, world, rng)) return node
    const mutation = createMutation(node, world, rng)
    logs = [systemEvent('variant-detected', `Variant signature detected in ${clusterCode(world, node.clusterId)}.`), ...logs]
    return {
      ...node,
      isVariant: true,
      variantProfile: mutation,
      leadership: Math.min(1, node.leadership + mutation.intensity),
      influenceRadius: node.influenceRadius + mutation.intensity * 28,
    }
  })
  const withNodes = { ...world, nodes, logs }
  return applyAssimilationWave(withNodes, rng)
}

export function applyAssimilationWave(world: WorldState, rng: Rng): WorldState {
  let logs = world.logs
  const clusters = world.clusters.map((cluster) => {
    const lead = world.nodes.find((node) => node.id === cluster.leadNodeId)
    if (!lead?.isVariant || !lead.variantProfile) return refreshLineage(cluster, world)
    if (!chance(rng, Math.min(1, lead.variantProfile.assimilationRate * 0.02))) return refreshLineage(cluster, world)
    logs = [systemEvent('assimilation-wave', `Assimilation wave observed in Cluster ${cluster.code}.`), ...logs]
    return lead.variantProfile.traitIds.reduce(
      (next, trait) => awardTraitXp(next, trait, 42, 'hybrid'),
      refreshLineage(cluster, world),
    )
  })
  return { ...world, clusters, logs }
}

function shouldMutate(node: SimulationNode, world: WorldState, rng: Rng) {
  const profile = getSpeciesProfile(world.clusters.find((cluster) => cluster.id === node.clusterId)?.speciesId ?? '')
  const energyPressure = node.energy > 118 ? 0.005 : 0
  const crisis = world.metrics.stability < 55 ? 0.004 : 0
  const climate = climateStateForWorld(world).mutationPressure
  return chance(rng, 0.0002 + profile.mutationBias * 0.0008 + node.gene.volatility * 0.0008 + energyPressure + crisis + climate)
}

function createMutation(node: SimulationNode, world: WorldState, rng: Rng): MutationProfile {
  const branch = pick(MUTATION_BRANCHES, rng)
  return {
    id: `M-${world.tickCount}-${node.id}`,
    kind: branch.kind,
    label: branch.label,
    traitIds: branch.traitIds,
    intensity: branch.intensity,
    assimilationRate: 0.15 + branch.intensity,
  }
}

function refreshLineage(cluster: Cluster, world: WorldState): Cluster {
  const variants = world.nodes.filter((node) => node.clusterId === cluster.id && node.isVariant)
  const grouped = new Map<string, number>()
  variants.forEach((node) => {
    if (node.variantProfile) grouped.set(node.variantProfile.id, (grouped.get(node.variantProfile.id) ?? 0) + 1)
  })
  const variantLineages = Array.from(grouped.entries()).map(([mutationId, population]) => {
    const sample = variants.find((node) => node.variantProfile?.id === mutationId)
    return {
      id: `VL-${mutationId}`,
      mutationId,
      label: sample?.variantProfile?.label ?? 'Variant Drift',
      bornAt: Date.now(),
      population,
      traitIds: sample?.variantProfile?.traitIds ?? [],
      leadNodeId: sample && sample.id === cluster.leadNodeId ? sample.id : undefined,
    }
  })
  return { ...cluster, variantLineages }
}

function clusterCode(world: WorldState, clusterId: string) {
  return `Cluster ${world.clusters.find((cluster) => cluster.id === clusterId)?.code ?? clusterId}`
}

function systemEvent(type: 'variant-detected' | 'assimilation-wave', message: string) {
  const at = Date.now()
  return { id: `L-${at}-${type}`, at, type, message }
}
