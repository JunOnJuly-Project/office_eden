import { create } from 'zustand'
import { DEFAULT_SEED, SNAPSHOT_SAVE_INTERVAL_TICKS } from '../simulation/constants'
import { applySimulationAction, createInitialWorld, tickWorld } from '../simulation/engine'
import { defaultModeForRuntime } from '../simulation/runtime'
import { archiveSnapshot, loadSnapshot, saveSnapshot } from '../simulation/storage'
import type { SimulationAction, SimulationMode, WorldState } from '../simulation/types'

type SimulationStore = {
  world: WorldState
  mode: SimulationMode
  isRunning: boolean
  start: () => void
  pause: () => void
  tick: (deltaMs: number) => void
  setMode: (mode: SimulationMode) => void
  resetWorkday: () => void
  applyAction: (action: SimulationAction) => void
}

const initialWorld = loadSnapshot() ?? createInitialWorld(DEFAULT_SEED)
const initialMode = defaultModeForRuntime()

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  world: { ...initialWorld, settings: { ...initialWorld.settings, mode: initialMode } },
  mode: initialMode,
  isRunning: true,
  start: () => set({ isRunning: true }),
  pause: () => set({ isRunning: false }),
  setMode: (mode) => setMode(mode, set, get),
  resetWorkday: () => resetWorkday(set),
  tick: (deltaMs) => setTick(deltaMs, set, get),
  applyAction: (action) => setAction(action, set, get),
}))

function setMode(
  mode: SimulationMode,
  set: (value: Partial<SimulationStore>) => void,
  get: () => SimulationStore,
) {
  const current = get().world
  const world = { ...current, settings: { ...current.settings, mode } }
  saveSnapshot(world)
  set({ mode, world })
}

function setTick(
  deltaMs: number,
  set: (value: Partial<SimulationStore>) => void,
  get: () => SimulationStore,
) {
  const world = tickWorld(get().world, deltaMs)
  if (world.tickCount % SNAPSHOT_SAVE_INTERVAL_TICKS === 0) saveSnapshot(world)
  set({ world })
}

function setAction(
  action: SimulationAction,
  set: (value: Partial<SimulationStore>) => void,
  get: () => SimulationStore,
) {
  const world = applySimulationAction(get().world, action)
  if (action.type === 'archive-snapshot') archiveSnapshot(world)
  saveSnapshot(world)
  set({ world })
}

function resetWorkday(set: (value: Partial<SimulationStore>) => void) {
  const mode = defaultModeForRuntime()
  const freshWorld = createInitialWorld(DEFAULT_SEED)
  const world = { ...freshWorld, settings: { ...freshWorld.settings, mode } }
  saveSnapshot(world)
  set({ world, mode })
}
