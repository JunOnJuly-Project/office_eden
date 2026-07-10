import { normalizeTraitId } from './species'
import type { Cluster, SpeciesTraitState, TraitSource } from './types'

export const TRAIT_CATALOG = [
  'Rallying',
  'Escort',
  'Defensive Ring',
  'Low Resource Efficiency',
  'Crisis Memory',
  'Recovery Pact',
  'Scouting',
  'Rare Tuning',
  'Peripheral Lineage',
  'Shared Routing',
  'Rare Sense',
  'Alliance Drift',
  'Resource Snatching',
  'Leader Challenge',
  'Territory Pressure',
  'Mutual Avoidance',
  'Ghosting',
  'Silent Pressure',
  'Wide Signal',
  'Interception',
  'Watchline',
  'Variant Drift',
  'Pattern Graft',
  'Trait Fork',
  'Coordinated Rally',
  'Predatory Efficiency',
  'Adaptive Scouting',
  'Signal Noise',
  'Fractured Lineage',
  'Unstable Hunger',
  'Nomad Memory',
  'Anomaly Sense',
  'Frenzy Crown',
  'Resource Heresy',
  'Splinter Pact',
  'Ritual Memory',
  'Famine Rite',
  'Mutation Vigil',
  'Border Oath',
  'Mourning Memory',
  'Faction Scar',
]

export function awardTraitXp(cluster: Cluster, traitLabel: string, amount: number, source: TraitSource = 'learned'): Cluster {
  const traitId = normalizeTraitId(traitLabel)
  const traits = [...cluster.traitStates]
  const index = traits.findIndex((trait) => trait.id === traitId)
  const current = index >= 0 ? traits[index] : createTrait(traitLabel, source)
  const next = levelTrait({ ...current, xp: current.xp + amount, dormant: false })
  if (index >= 0) traits[index] = next
  else traits.push(next)
  return { ...cluster, traitStates: traits, speciesMomentum: cluster.speciesMomentum + amount * 0.02 }
}

export function contaminateTrait(cluster: Cluster, traitLabel: string, amount: number): Cluster {
  const traitId = normalizeTraitId(traitLabel)
  const index = cluster.traitStates.findIndex((trait) => trait.id === traitId)
  if (index < 0) return addContaminatedTrait(cluster, traitLabel, amount)
  const traits = cluster.traitStates.map((trait) => {
    if (trait.id !== traitId) return trait
    const contamination = Math.min(100, trait.contamination + amount)
    const source = contamination > 65 ? 'corrupted' : trait.source
    return { ...trait, source, contamination, stability: Math.max(0, trait.stability - amount * 0.4) }
  })
  return { ...cluster, traitStates: traits }
}

function addContaminatedTrait(cluster: Cluster, traitLabel: string, amount: number) {
  const trait = createTrait(traitLabel, 'corrupted')
  const contaminated = levelTrait({
    ...trait,
    xp: amount,
    contamination: Math.min(100, amount),
    stability: Math.max(0, trait.stability - amount * 0.4),
  })
  return { ...cluster, traitStates: [...cluster.traitStates, contaminated] }
}

export function fuseTraits(cluster: Cluster, first: string, second: string, hybrid: string): Cluster {
  const hasFirst = hasTrait(cluster, first)
  const hasSecond = hasTrait(cluster, second)
  if (!hasFirst || !hasSecond) return cluster
  return awardTraitXp(cluster, hybrid, 36, 'hybrid')
}

export function dominantTraits(cluster: Cluster, count = 2) {
  return [...safeTraitStates(cluster)]
    .filter((trait) => !trait.dormant)
    .sort((a, b) => b.level - a.level || b.xp - a.xp)
    .slice(0, count)
}

export function hasTrait(cluster: Cluster, label: string) {
  return safeTraitStates(cluster).some((trait) => trait.id === normalizeTraitId(label))
}

function safeTraitStates(cluster: Cluster) {
  return Array.isArray(cluster.traitStates) ? cluster.traitStates : []
}

function createTrait(label: string, source: TraitSource): SpeciesTraitState {
  return {
    id: normalizeTraitId(label),
    label,
    level: 1,
    xp: 0,
    stability: source === 'corrupted' ? 30 : 64,
    source,
    lineage: [label],
    contamination: source === 'absorbed' ? 16 : 0,
    dormant: false,
  }
}

function levelTrait(trait: SpeciesTraitState): SpeciesTraitState {
  const level = Math.min(5, 1 + Math.floor(trait.xp / 100))
  return { ...trait, level, stability: Math.min(100, trait.stability + level * 0.8) }
}
