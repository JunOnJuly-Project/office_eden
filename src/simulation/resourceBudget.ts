import { MAX_RESOURCES } from './constants'
import type { Resource, WorldState } from './types'

export function resourceLimitFor(world: WorldState) {
  return Math.min(MAX_RESOURCES, world.settings.maxResources)
}

export function enforceResourceBudget(world: WorldState): WorldState {
  const maxResources = resourceLimitFor(world)
  const settings = world.settings.maxResources === maxResources ? world.settings : { ...world.settings, maxResources }
  const resources = trimResources(world.resources, maxResources)
  return resources === world.resources && settings === world.settings ? world : { ...world, resources, settings }
}

export function appendBudgetedResources(resources: Resource[], next: Resource[], limit: number) {
  return trimResources([...resources, ...next], limit)
}

export function trimResources(resources: Resource[], limit: number) {
  if (resources.length <= limit) return resources
  return [...resources].sort((a, b) => resourceValue(b) - resourceValue(a)).slice(0, limit)
}

function resourceValue(resource: Resource) {
  const rarity = resource.type === 'rare' ? 8 : resource.type === 'unstable' ? 5 : resource.type === 'dense' ? 4 : 0
  return (resource.nutrition || resource.amount) + resource.signalRadius * 0.08 - resource.volatilityRisk * 4 + rarity
}
