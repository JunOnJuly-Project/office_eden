import {
  FAMINE_RESOURCE_TARGET,
  NODE_SOFT_CAP,
  RESOURCE_BATCH_SIZE,
} from './constants'
import { climateStateForWorld, isScarcitySeason } from './climate'
import { pick, type Rng } from './rng'
import type { Sector, WorldState } from './types'

export function isFamineActive(world: WorldState) {
  return world.ecology.famineUntilTick > world.tickCount
}

export function isWarActive(world: WorldState) {
  return world.ecology.warUntilTick > world.tickCount
}

export function isResourceConcentrated(world: WorldState) {
  return Boolean(world.ecology.resourceConcentrationSectorId) && world.ecology.concentrationUntilTick > world.tickCount
}

export function energyDrainMultiplier(world: WorldState) {
  const pressure = Math.max(0, world.metrics.resourcePressure - 35) / 70
  const crowd = Math.max(0, world.nodes.length - NODE_SOFT_CAP) / Math.max(1, world.settings.maxNodes - NODE_SOFT_CAP)
  const famine = isFamineActive(world) ? 1.35 : 0
  const war = isWarActive(world) ? 0.55 : 0
  return (1 + pressure * 0.85 + crowd * 1.4 + famine + war) * climateStateForWorld(world).drainMultiplier
}

export function replicationPressureFactor(world: WorldState, projectedCount: number) {
  const population = Math.max(0, projectedCount - NODE_SOFT_CAP) / Math.max(1, world.settings.maxNodes - NODE_SOFT_CAP)
  const crowdFactor = Math.max(0.05, 1 - population * 1.25)
  const pressureFactor = Math.max(0.18, 1 - Math.max(0, world.metrics.resourcePressure - 30) / 80)
  const famineFactor = isFamineActive(world) ? 0.12 : 1
  const warFactor = isWarActive(world) ? 0.55 : 1
  return crowdFactor * pressureFactor * famineFactor * warFactor
}

export function resourceTargetFor(world: WorldState) {
  const base = 42 + Math.floor(world.nodes.length * 0.1)
  if (isFamineActive(world)) return Math.min(FAMINE_RESOURCE_TARGET, Math.max(24, Math.floor(base * 0.35)))
  const convergenceBonus = isResourceConcentrated(world) ? 18 : 0
  const climate = climateStateForWorld(world)
  return Math.min(world.settings.maxResources, Math.floor((base + convergenceBonus) * climate.resourceMultiplier))
}

export function resourceBatchSizeFor(world: WorldState, shortage: number) {
  if (isFamineActive(world)) return Math.min(4, shortage)
  const climateSize = Math.max(2, Math.ceil(RESOURCE_BATCH_SIZE * climateStateForWorld(world).resourceMultiplier))
  if (isResourceConcentrated(world)) return Math.min(Math.ceil(climateSize * 1.4), shortage)
  return Math.min(climateSize, shortage)
}

export function spawnSectorFor(world: WorldState, rng: Rng): Sector {
  const focused = world.ecology.resourceConcentrationSectorId
    ? world.sectors.find((sector) => sector.id === world.ecology.resourceConcentrationSectorId)
    : undefined
  if (focused && isResourceConcentrated(world)) return focused
  const stressed = world.sectors.filter((sector) => sector.resourceDensity < 0.4 || sector.ambientRisk > 0.55)
  return isScarcitySeason(world) && stressed.length > 0 ? pick(stressed, rng) : pick(world.sectors, rng)
}
