import { RESOURCE_BATCH_SIZE } from './constants'
import { spawnResourceForSector } from './resourceEcology'
import { chance, type Rng } from './rng'
import { getSpeciesProfile } from './species'
import { awardTraitXp } from './traits'
import type { Cluster, Sector, Territory, TerritoryStructure, WorldState } from './types'

export function updateTerritories(world: WorldState, rng: Rng): WorldState {
  let next = establishClaims(world, rng)
  next = developTerritories(next, rng)
  next = contestTerritories(next)
  return refreshSectorTerritories(next)
}

export function territoryForSector(world: WorldState, sectorId: string) {
  return (world.territories ?? []).find((territory) => territory.sectorId === sectorId)
}

function establishClaims(world: WorldState, rng: Rng): WorldState {
  let territories = [...(world.territories ?? [])]
  let logs = world.logs

  for (const sector of world.sectors) {
    if (territories.some((territory) => territory.sectorId === sector.id)) continue
    const owner = dominantClusterInSector(world, sector)
    if (!owner || !canClaim(world, sector, owner, rng)) continue
    const territory = createTerritory(owner, sector)
    territories = [...territories, territory]
    logs = [systemEvent('territory-claim', `Territory claim established in ${sector.name} by Cluster ${owner.code}.`), ...logs]
  }
  return { ...world, territories, logs }
}

function developTerritories(world: WorldState, rng: Rng): WorldState {
  let resources = [...world.resources]
  const territories = (world.territories ?? []).map((territory) => {
    const cluster = world.clusters.find((item) => item.id === territory.ownerClusterId)
    if (!cluster) return territory
    const level = Math.min(5, territory.level + (territory.influence > 72 && chance(rng, 0.08) ? 1 : 0))
    const structures = structuresFor(level, cluster)
    const sector = world.sectors.find((item) => item.id === territory.sectorId)
    if (sector && structures.includes('Resource Garden') && chance(rng, 0.22)) {
      resources = [...resources, ...Array.from({ length: RESOURCE_BATCH_SIZE / 3 }, (_, index) => spawnResourceForSector(sector, rng, `TR-${world.tickCount}-${index}`))]
    }
    return {
      ...territory,
      level,
      structures,
      prosperity: Math.min(100, territory.prosperity + level * 0.4),
      defense: Math.min(100, territory.defense + level * 0.3),
      stability: Math.min(100, territory.stability + level * 0.2),
    }
  })
  const clusters = world.clusters.map((cluster) => {
    const owned = territories.filter((territory) => territory.ownerClusterId === cluster.id)
    return owned.length > 0 ? awardTraitXp({ ...cluster, territoryIds: owned.map((territory) => territory.id) }, 'Territory Pressure', owned.length * 2, 'learned') : cluster
  })
  return { ...world, territories, resources, clusters }
}

function contestTerritories(world: WorldState): WorldState {
  let logs = world.logs
  const territories = (world.territories ?? []).map((territory) => {
    const sector = world.sectors.find((item) => item.id === territory.sectorId)
    if (!sector) return territory
    const contenders = contendersInSector(world, sector, territory.ownerClusterId)
    if (contenders.length === 0) return { ...territory, contestedBy: [] }
    if (world.tickCount % 30 === 0) {
      logs = [systemEvent('territory-contested', `Sector boundary pressure increased in ${sector.name}.`), ...logs]
    }
    return {
      ...territory,
      contestedBy: contenders.map((cluster) => cluster.id),
      influence: Math.max(0, territory.influence - contenders.length * 3),
      stability: Math.max(0, territory.stability - contenders.length * 2),
    }
  })
  return { ...world, territories, logs }
}

function refreshSectorTerritories(world: WorldState): WorldState {
  const sectors = world.sectors.map((sector) => {
    const territory = territoryForSector(world, sector.id)
    return { ...sector, territoryId: territory?.id }
  })
  return { ...world, sectors }
}

function dominantClusterInSector(world: WorldState, sector: Sector): Cluster | undefined {
  const counts = new Map<string, number>()
  world.nodes.filter((node) => contains(sector, node.x, node.y)).forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  const [clusterId, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!clusterId || count < 12) return undefined
  return world.clusters.find((cluster) => cluster.id === clusterId)
}

function contendersInSector(world: WorldState, sector: Sector, ownerId: string) {
  const counts = new Map<string, number>()
  world.nodes.filter((node) => contains(sector, node.x, node.y) && node.clusterId !== ownerId).forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  return [...counts.entries()].filter(([, count]) => count >= 8).map(([clusterId]) => world.clusters.find((cluster) => cluster.id === clusterId)).filter(Boolean) as Cluster[]
}

function canClaim(world: WorldState, sector: Sector, cluster: Cluster, rng: Rng) {
  const lead = world.nodes.find((node) => node.id === cluster.leadNodeId)
  const leadInside = lead ? contains(sector, lead.x, lead.y) : false
  return leadInside || chance(rng, 0.08 + cluster.speciesMomentum * 0.002)
}

function createTerritory(cluster: Cluster, sector: Sector): Territory {
  const profile = getSpeciesProfile(cluster.speciesId)
  return {
    id: `T-${cluster.id}-${sector.id}`,
    ownerClusterId: cluster.id,
    sectorId: sector.id,
    influence: 58,
    level: 1,
    stability: 64,
    prosperity: 46,
    resourceBias: Object.entries(profile.resourceAffinity).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([type]) => type as Territory['resourceBias'][number]),
    defense: 34,
    contestedBy: [],
    structures: ['Signal Anchor'],
  }
}

function structuresFor(level: number, cluster: Cluster): TerritoryStructure[] {
  const base: TerritoryStructure[] = ['Signal Anchor']
  if (level >= 2) base.push('Resource Garden')
  if (level >= 3) base.push(cluster.speciesId.includes('rose') ? 'Watchline' : 'Recovery Buffer')
  if (level >= 4) base.push(cluster.speciesId.includes('khaki') ? 'Mutation Site' : 'Nursery Field')
  if (level >= 5) base.push(cluster.speciesId.includes('violet') ? 'Exchange Zone' : 'Archive Cache')
  return base
}

function contains(sector: Sector, x: number, y: number) {
  return x >= sector.x && x <= sector.x + sector.width && y >= sector.y && y <= sector.y + sector.height
}

function systemEvent(type: 'territory-claim' | 'territory-contested', message: string) {
  const at = Date.now()
  return { id: `L-${at}-${type}`, at, type, message }
}
