import type { MovementStyle, NodeGene, ResourceType, SpeciesTraitState, TraitSource } from './types'

export type SpeciesProfile = {
  id: string
  name: string
  code: string
  color: string
  behaviorTags: string[]
  baseGene: NodeGene
  movementStyle: MovementStyle
  resourceAffinity: Record<ResourceType, number>
  sectorAffinity: string[]
  socialBias: number
  conflictBias: number
  allianceBias: number
  mutationBias: number
  riskTolerance: number
  cohesionRadius: number
  separationRadius: number
  crowdTolerance: number
  nativeTraits: string[]
}

export const SPECIES_PROFILES: SpeciesProfile[] = [
  {
    id: 'blue-rally',
    name: 'Blue Signal Group',
    code: 'A-01',
    color: '#5b7f95',
    behaviorTags: ['Rallying', 'Escort'],
    baseGene: gene(0.62, 58, 0.68, 0.48, 0.54, 0.22, 0.86, 0.18, 0.5, 30_000),
    movementStyle: 'rally',
    resourceAffinity: { normal: 1.05, dense: 1.35, unstable: 0.76, rare: 0.9 },
    sectorAffinity: ['S-1', 'S-2'],
    socialBias: 0.88,
    conflictBias: 0.18,
    allianceBias: 0.52,
    mutationBias: 0.2,
    riskTolerance: 0.34,
    cohesionRadius: 56,
    separationRadius: 12,
    crowdTolerance: 0.78,
    nativeTraits: ['Rallying', 'Escort', 'Defensive Ring'],
  },
  {
    id: 'olive-efficient',
    name: 'Olive Continuity Unit',
    code: 'B-02',
    color: '#7b8f63',
    behaviorTags: ['Efficient', 'Long Memory'],
    baseGene: gene(0.42, 46, 0.92, 0.34, 0.84, 0.12, 0.46, 0.12, 0.34, 42_000),
    movementStyle: 'efficient',
    resourceAffinity: { normal: 1.32, dense: 1.04, unstable: 0.5, rare: 0.8 },
    sectorAffinity: ['S-5', 'S-6'],
    socialBias: 0.48,
    conflictBias: 0.1,
    allianceBias: 0.7,
    mutationBias: 0.1,
    riskTolerance: 0.28,
    cohesionRadius: 30,
    separationRadius: 16,
    crowdTolerance: 0.62,
    nativeTraits: ['Low Resource Efficiency', 'Crisis Memory', 'Recovery Pact'],
  },
  {
    id: 'amber-peripheral',
    name: 'Amber Peripheral Line',
    code: 'C-03',
    color: '#9a7a48',
    behaviorTags: ['Scouting', 'Peripheral'],
    baseGene: gene(0.76, 68, 0.56, 0.42, 0.48, 0.42, 0.18, 0.22, 0.9, 25_000),
    movementStyle: 'peripheral',
    resourceAffinity: { normal: 0.82, dense: 0.86, unstable: 0.92, rare: 1.62 },
    sectorAffinity: ['S-4', 'S-8'],
    socialBias: 0.16,
    conflictBias: 0.22,
    allianceBias: 0.28,
    mutationBias: 0.44,
    riskTolerance: 0.58,
    cohesionRadius: 18,
    separationRadius: 26,
    crowdTolerance: 0.28,
    nativeTraits: ['Scouting', 'Rare Tuning', 'Peripheral Lineage'],
  },
  {
    id: 'violet-signal',
    name: 'Violet Signal Pact',
    code: 'D-04',
    color: '#786f9c',
    behaviorTags: ['Signal', 'Shared Sector'],
    baseGene: gene(0.58, 82, 0.62, 0.46, 0.52, 0.38, 0.66, 0.2, 0.66, 28_000),
    movementStyle: 'signal',
    resourceAffinity: { normal: 0.88, dense: 1.28, unstable: 1.08, rare: 1.4 },
    sectorAffinity: ['S-3', 'S-4'],
    socialBias: 0.72,
    conflictBias: 0.16,
    allianceBias: 0.82,
    mutationBias: 0.36,
    riskTolerance: 0.6,
    cohesionRadius: 42,
    separationRadius: 14,
    crowdTolerance: 0.68,
    nativeTraits: ['Shared Routing', 'Rare Sense', 'Alliance Drift'],
  },
  {
    id: 'rose-raid',
    name: 'Rose Pressure Cell',
    code: 'E-05',
    color: '#9a6870',
    behaviorTags: ['Raid', 'Leader Challenge'],
    baseGene: gene(0.96, 52, 0.48, 0.78, 0.34, 0.5, 0.34, 0.82, 0.52, 18_000),
    movementStyle: 'raid',
    resourceAffinity: { normal: 0.74, dense: 1.58, unstable: 1.46, rare: 0.92 },
    sectorAffinity: ['S-3', 'S-7'],
    socialBias: 0.42,
    conflictBias: 0.88,
    allianceBias: 0.12,
    mutationBias: 0.5,
    riskTolerance: 0.78,
    cohesionRadius: 26,
    separationRadius: 12,
    crowdTolerance: 0.82,
    nativeTraits: ['Resource Snatching', 'Leader Challenge', 'Territory Pressure'],
  },
  {
    id: 'teal-quiet',
    name: 'Teal Quiet Process',
    code: 'F-06',
    color: '#528579',
    behaviorTags: ['Quiet', 'Avoidance'],
    baseGene: gene(0.5, 54, 0.8, 0.28, 0.76, 0.16, 0.24, 0.08, 0.62, 38_000),
    movementStyle: 'quiet',
    resourceAffinity: { normal: 1.16, dense: 0.88, unstable: 0.4, rare: 1.04 },
    sectorAffinity: ['S-6', 'S-8'],
    socialBias: 0.18,
    conflictBias: 0.06,
    allianceBias: 0.5,
    mutationBias: 0.18,
    riskTolerance: 0.22,
    cohesionRadius: 16,
    separationRadius: 34,
    crowdTolerance: 0.2,
    nativeTraits: ['Mutual Avoidance', 'Ghosting', 'Silent Pressure'],
  },
  {
    id: 'slate-scout',
    name: 'Slate Long Range',
    code: 'G-07',
    color: '#6f7d8d',
    behaviorTags: ['Wide Signal', 'Interception'],
    baseGene: gene(0.64, 96, 0.58, 0.4, 0.46, 0.3, 0.28, 0.46, 0.82, 27_000),
    movementStyle: 'long-range',
    resourceAffinity: { normal: 0.92, dense: 1.12, unstable: 0.94, rare: 1.5 },
    sectorAffinity: ['S-2', 'S-4', 'S-7'],
    socialBias: 0.3,
    conflictBias: 0.5,
    allianceBias: 0.28,
    mutationBias: 0.28,
    riskTolerance: 0.46,
    cohesionRadius: 22,
    separationRadius: 20,
    crowdTolerance: 0.42,
    nativeTraits: ['Wide Signal', 'Interception', 'Watchline'],
  },
  {
    id: 'khaki-adaptive',
    name: 'Khaki Adaptive Branch',
    code: 'H-08',
    color: '#8b805e',
    behaviorTags: ['Adaptive', 'Trait Fork'],
    baseGene: gene(0.62, 60, 0.62, 0.5, 0.58, 0.72, 0.42, 0.34, 0.68, 29_000),
    movementStyle: 'adaptive',
    resourceAffinity: { normal: 1, dense: 1.08, unstable: 1.22, rare: 1.24 },
    sectorAffinity: ['S-1', 'S-5', 'S-8'],
    socialBias: 0.48,
    conflictBias: 0.4,
    allianceBias: 0.42,
    mutationBias: 0.8,
    riskTolerance: 0.68,
    cohesionRadius: 30,
    separationRadius: 18,
    crowdTolerance: 0.56,
    nativeTraits: ['Variant Drift', 'Pattern Graft', 'Trait Fork'],
  },
]

export function getSpeciesProfile(speciesId: string) {
  return SPECIES_PROFILES.find((profile) => profile.id === speciesId) ?? SPECIES_PROFILES[0]
}

export function createNativeTrait(id: string, source: TraitSource = 'native'): SpeciesTraitState {
  return {
    id: normalizeTraitId(id),
    label: id,
    level: 1,
    xp: 0,
    stability: source === 'corrupted' ? 34 : 72,
    source,
    lineage: [id],
    contamination: source === 'absorbed' || source === 'corrupted' ? 18 : 0,
    dormant: source === 'dormant',
  }
}

export function normalizeTraitId(label: string) {
  return label.toLowerCase().replaceAll(' ', '-')
}

function gene(
  speed: number,
  vision: number,
  efficiency: number,
  replication: number,
  resilience: number,
  volatility: number,
  cohesion: number,
  aggression: number,
  curiosity: number,
  lifespan: number,
): NodeGene {
  return { speed, vision, efficiency, replication, resilience, volatility, cohesion, aggression, curiosity, lifespan }
}
