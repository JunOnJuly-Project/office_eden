import { SEASON_DURATION_TICKS } from './constants'
import type { ClimateState, SeasonId, WorldState } from './types'

const SEASONS: Record<SeasonId, Omit<ClimateState, 'phase' | 'startedAtTick'>> = {
  bloom: { season: 'bloom', label: 'Bloom', resourceMultiplier: 1.22, drainMultiplier: 0.92, mutationPressure: 0.0001 },
  dry: { season: 'dry', label: 'Dry Spell', resourceMultiplier: 0.68, drainMultiplier: 1.18, mutationPressure: 0.0004 },
  storm: { season: 'storm', label: 'Static Storm', resourceMultiplier: 0.94, drainMultiplier: 1.08, mutationPressure: 0.0012 },
  cold: { season: 'cold', label: 'Long Quiet', resourceMultiplier: 0.82, drainMultiplier: 1.02, mutationPressure: 0.00025 },
}

const ORDER: SeasonId[] = ['bloom', 'dry', 'storm', 'cold']

export function climateStateForTick(tick: number): ClimateState {
  const seasonIndex = Math.floor(tick / SEASON_DURATION_TICKS) % ORDER.length
  const startedAtTick = Math.floor(tick / SEASON_DURATION_TICKS) * SEASON_DURATION_TICKS
  const phase = (tick - startedAtTick) / SEASON_DURATION_TICKS
  return { ...SEASONS[ORDER[seasonIndex]], phase, startedAtTick }
}

export function climateStateForWorld(world: WorldState): ClimateState {
  return climateStateForTick(world.tickCount)
}

export function isScarcitySeason(world: WorldState) {
  return climateStateForWorld(world).resourceMultiplier < 0.9
}
