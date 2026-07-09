import type { Resource, ResourceType, Sector } from './types'
import { nextRange, pick, type Rng } from './rng'

export const RESOURCE_TRAITS: Record<ResourceType, { signalRadius: number; nutrition: number; volatilityRisk: number; tags: string[] }> = {
  normal: { signalRadius: 48, nutrition: 1, volatilityRisk: 0.04, tags: ['stable'] },
  dense: { signalRadius: 58, nutrition: 1.34, volatilityRisk: 0.08, tags: ['dense', 'growth'] },
  unstable: { signalRadius: 70, nutrition: 1.58, volatilityRisk: 0.34, tags: ['unstable', 'mutation'] },
  rare: { signalRadius: 92, nutrition: 1.48, volatilityRisk: 0.18, tags: ['rare', 'signal'] },
}

const CLIMATE_TABLE: Array<{ climate: ResourceType; preferred: ResourceType[]; risk: number }> = [
  { climate: 'dense', preferred: ['dense', 'normal'], risk: 0.12 },
  { climate: 'normal', preferred: ['normal', 'dense'], risk: 0.06 },
  { climate: 'unstable', preferred: ['unstable', 'dense'], risk: 0.28 },
  { climate: 'rare', preferred: ['rare', 'normal'], risk: 0.18 },
  { climate: 'normal', preferred: ['normal', 'rare'], risk: 0.08 },
  { climate: 'normal', preferred: ['normal'], risk: 0.04 },
  { climate: 'unstable', preferred: ['unstable', 'normal'], risk: 0.24 },
  { climate: 'rare', preferred: ['rare', 'normal'], risk: 0.16 },
]

export function climateForSector(index: number) {
  return CLIMATE_TABLE[index % CLIMATE_TABLE.length]
}

export function enrichResource(resource: Resource, type: ResourceType = resource.type): Resource {
  const traits = RESOURCE_TRAITS[type]
  return {
    ...resource,
    type,
    signalRadius: traits.signalRadius,
    nutrition: resource.amount * traits.nutrition,
    volatilityRisk: traits.volatilityRisk,
    affinityTags: traits.tags,
  }
}

export function spawnResourceForSector(sector: Sector, rng: Rng, id: string): Resource {
  const type = weightedResourceType(sector, rng)
  return enrichResource({
    id,
    type,
    x: nextRange(rng, sector.x, sector.x + sector.width),
    y: nextRange(rng, sector.y, sector.y + sector.height),
    amount: type === 'dense' ? nextRange(rng, 22, 38) : nextRange(rng, 10, 24),
    decayRate: type === 'unstable' ? 0.012 : 0.004,
    signalRadius: 0,
    nutrition: 0,
    volatilityRisk: 0,
    affinityTags: [],
  }, type)
}

export function weightedResourceType(sector: Sector, rng: Rng): ResourceType {
  const preferred = sector.preferredResourceTypes?.length ? sector.preferredResourceTypes : [sector.resourceClimate ?? 'normal']
  const choices = [
    ...preferred,
    ...preferred,
    sector.resourceClimate ?? 'normal',
    'normal' as const,
  ]
  return pick(choices, rng)
}
