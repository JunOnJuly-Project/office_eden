import { SECTOR_COLUMNS, SECTOR_ROWS, STORAGE_SCHEMA_VERSION } from './constants'
import type { WorldState } from './types'

const SNAPSHOT_KEY = 'office-eden:snapshot'
const ARCHIVE_KEY = 'office-eden:archives'

export function loadSnapshot(): WorldState | undefined {
  const snapshot = readJson<WorldState>(SNAPSHOT_KEY)
  if (snapshot?.schemaVersion !== STORAGE_SCHEMA_VERSION) return undefined
  if (!isDeepEcologySnapshot(snapshot)) return undefined
  return snapshot
}

export function saveSnapshot(world: WorldState) {
  writeJson(SNAPSHOT_KEY, world)
}

export function archiveSnapshot(world: WorldState) {
  const archives = readJson<WorldState[]>(ARCHIVE_KEY) ?? []
  writeJson(ARCHIVE_KEY, [world, ...archives].slice(0, 12))
}

function readJson<T>(key: string): T | undefined {
  if (!canUseStorage()) return undefined
  const value = window.localStorage.getItem(key)
  return value ? (JSON.parse(value) as T) : undefined
}

function writeJson(key: string, value: unknown) {
  if (!canUseStorage()) return
  window.localStorage.setItem(key, JSON.stringify(value))
}

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

function isDeepEcologySnapshot(snapshot: WorldState) {
  return Array.isArray(snapshot.territories)
    && typeof snapshot.ecology?.famineUntilTick === 'number'
    && typeof snapshot.chronicle?.climate?.season === 'string'
    && typeof snapshot.creature?.lastUpdatedTick === 'number'
    && typeof snapshot.ecology?.expansionUntilTick === 'number'
    && typeof snapshot.ecology?.wildUntilTick === 'number'
    && snapshot.sectors.length === SECTOR_COLUMNS * SECTOR_ROWS
    && snapshot.clusters.every((cluster) => Array.isArray(cluster.traitStates) && typeof cluster.speciesId === 'string')
    && snapshot.nodes.every((node) => typeof node.isVariant === 'boolean' && typeof node.lastSpawnTick === 'number')
    && snapshot.resources.every((resource) => typeof resource.signalRadius === 'number')
    && snapshot.territories.every((territory) => typeof territory.claimPressure === 'object' && typeof territory.occupationStyle === 'string')
}
