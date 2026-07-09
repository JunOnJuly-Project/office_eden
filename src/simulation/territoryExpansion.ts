import { EXPANSION_DURATION_TICKS, SECTOR_COLUMNS, SECTOR_ROWS } from './constants'
import { getSpeciesProfile } from './species'
import { sectorCenter } from './spatial'
import type { Cluster, Sector, Territory, WorldState } from './types'

export type ExpansionCandidate = {
  cluster: Cluster
  sector: Sector
  targetTerritory?: Territory
}

export function isExpansionActive(world: WorldState) {
  return Boolean(world.ecology.expansionClusterId && world.ecology.expansionSectorId && world.ecology.expansionUntilTick > world.tickCount)
}

export function expansionSector(world: WorldState) {
  return world.sectors.find((sector) => sector.id === world.ecology.expansionSectorId)
}

export function findExpansionCandidate(world: WorldState, random = 0): ExpansionCandidate | undefined {
  const territories = world.territories ?? []
  const candidates = world.clusters
    .filter((cluster) => cluster.population >= 8 && territories.some((territory) => territory.ownerClusterId === cluster.id))
    .flatMap((cluster) => frontierForCluster(world, cluster).map((sector) => ({ cluster, sector, score: expansionScore(world, cluster, sector, random) })))
    .sort((a, b) => b.score - a.score)
  const candidate = candidates[0]
  if (!candidate) return undefined
  return { cluster: candidate.cluster, sector: candidate.sector, targetTerritory: territoryForSector(world, candidate.sector.id) }
}

export function applyExpansionCampaign(world: WorldState, clusterId: string | undefined, sectorId: string | undefined): WorldState {
  if (!clusterId || !sectorId) return world
  return {
    ...world,
    territories: seedClaimPressure(world, clusterId, sectorId),
    ecology: {
      ...world.ecology,
      expansionClusterId: clusterId,
      expansionSectorId: sectorId,
      expansionUntilTick: world.tickCount + EXPANSION_DURATION_TICKS,
      lastExpansionTick: world.tickCount,
    },
  }
}

export function frontierForCluster(world: WorldState, cluster: Cluster) {
  const ownedSectorIds = new Set(world.territories.filter((territory) => territory.ownerClusterId === cluster.id).map((territory) => territory.sectorId))
  const frontierIds = new Set([...ownedSectorIds].flatMap((sectorId) => adjacentSectorIds(sectorId)).filter((sectorId) => !ownedSectorIds.has(sectorId)))
  return [...frontierIds].map((sectorId) => world.sectors.find((sector) => sector.id === sectorId)).filter(Boolean) as Sector[]
}

function seedClaimPressure(world: WorldState, clusterId: string, sectorId: string) {
  return world.territories.map((territory) => {
    if (territory.sectorId !== sectorId || territory.ownerClusterId === clusterId) return territory
    return {
      ...territory,
      contestedBy: [...new Set([...territory.contestedBy, clusterId])],
      claimPressure: { ...territory.claimPressure, [clusterId]: Math.max(territory.claimPressure[clusterId] ?? 0, 34) },
    }
  })
}

function expansionScore(world: WorldState, cluster: Cluster, sector: Sector, random: number) {
  const profile = getSpeciesProfile(cluster.speciesId)
  const territory = territoryForSector(world, sector.id)
  const emptyBonus = territory ? 0 : 20
  const conflict = territory && territory.ownerClusterId !== cluster.id ? profile.conflictBias * 22 : 0
  const reach = distanceToOwnedCenter(world, cluster.id, sector)
  return cluster.population * 0.35 + cluster.territoryIds.length * 4 + expansionBias(profile.movementStyle) + sector.resourceDensity * 8 + emptyBonus + conflict - reach * 0.04 + random
}

function distanceToOwnedCenter(world: WorldState, clusterId: string, sector: Sector) {
  const target = sectorCenter(sector)
  const centers = world.territories
    .filter((territory) => territory.ownerClusterId === clusterId)
    .map((territory) => world.sectors.find((item) => item.id === territory.sectorId))
    .filter(Boolean)
    .map((item) => sectorCenter(item as Sector))
  return centers.reduce((best, center) => Math.min(best, Math.hypot(center.x - target.x, center.y - target.y)), Number.POSITIVE_INFINITY)
}

function expansionBias(style: string) {
  if (style === 'raid') return 36
  if (style === 'peripheral' || style === 'long-range') return 28
  if (style === 'adaptive') return 24
  if (style === 'signal') return 18
  if (style === 'rally') return 10
  if (style === 'efficient') return 6
  return -10
}

function territoryForSector(world: WorldState, sectorId: string) {
  return world.territories.find((territory) => territory.sectorId === sectorId)
}

function adjacentSectorIds(sectorId: string) {
  const index = Number(sectorId.slice(2)) - 1
  const col = index % SECTOR_COLUMNS
  const row = Math.floor(index / SECTOR_COLUMNS)
  return [
    sectorIdAt(col - 1, row),
    sectorIdAt(col + 1, row),
    sectorIdAt(col, row - 1),
    sectorIdAt(col, row + 1),
  ].filter(Boolean) as string[]
}

function sectorIdAt(col: number, row: number) {
  if (col < 0 || col >= SECTOR_COLUMNS || row < 0 || row >= SECTOR_ROWS) return undefined
  return `S-${row * SECTOR_COLUMNS + col + 1}`
}
