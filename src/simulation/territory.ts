import { RESOURCE_BATCH_SIZE } from './constants'
import { spawnResourceForSector } from './resourceEcology'
import { chance, type Rng } from './rng'
import { getSpeciesProfile } from './species'
import { indexNodesBySector } from './spatial'
import { awardTraitXp } from './traits'
import type { Cluster, OccupationStyle, Sector, SimulationNode, Territory, TerritoryStructure, WorldState } from './types'

const CLAIM_NODE_THRESHOLD = 2
const CONTEST_NODE_THRESHOLD = 2
const OCCUPATION_THRESHOLD = 100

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
  let claimLogs = 0
  const nodeIndex = indexNodesBySector(world)

  for (const sector of world.sectors) {
    if (territories.some((territory) => territory.sectorId === sector.id)) continue
    const nodes = nodeIndex.get(sector.id) ?? []
    const owner = dominantClusterInSector(world, nodes)
    if (!owner || !canClaim(world, sector, owner, nodes, rng)) continue
    const territory = createTerritory(owner, sector)
    territories = [...territories, territory]
    if (world.tickCount % 24 === 0 && claimLogs < 2) {
      logs = [systemEvent('territory-claim', `Territory claim established in ${sector.name} by Cluster ${owner.code}.`), ...logs]
      claimLogs += 1
    }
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
  let contestedLogs = 0
  let shiftLogs = 0
  const nodeIndex = indexNodesBySector(world)
  const territories = (world.territories ?? []).map((territory) => {
    const sector = world.sectors.find((item) => item.id === territory.sectorId)
    if (!sector) return territory
    const nodes = nodeIndex.get(sector.id) ?? []
    const contenders = contendersInSector(world, territory.ownerClusterId, nodes)
    if (contenders.length === 0) return { ...territory, contestedBy: [], claimPressure: decayClaims(territory.claimPressure) }
    const pressure = buildClaimPressure(world, sector, territory, contenders, nodes)
    const strongest = strongestClaim(pressure)
    const influence = Math.max(0, territory.influence - (strongest?.value ?? 0) * 0.05)
    if (world.tickCount % 45 === 0 && contestedLogs < 3) {
      logs = [systemEvent('territory-contested', `Sector boundary pressure increased in ${sector.name}.`), ...logs]
      contestedLogs += 1
    }
    if (strongest && strongest.value >= OCCUPATION_THRESHOLD && canShift(world, territory)) {
      const winner = world.clusters.find((cluster) => cluster.id === strongest.clusterId)
      if (!winner) return territory
      if (world.tickCount % 8 === 0 && shiftLogs < 2) {
        logs = [systemEvent('territory-shift', `${occupationLabel(styleFor(winner))} shifted ${sector.name} to Cluster ${winner.code}.`), ...logs]
        shiftLogs += 1
      }
      return {
        ...territory,
        ownerClusterId: winner.id,
        contestedBy: [territory.ownerClusterId],
        influence: 42,
        stability: Math.max(16, territory.stability - 18),
        defense: Math.max(12, territory.defense - 10),
        claimPressure: {},
        occupationStyle: styleFor(winner),
        lastShiftTick: world.tickCount,
      }
    }
    return {
      ...territory,
      contestedBy: contenders.map((cluster) => cluster.id),
      influence,
      claimPressure: pressure,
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

function dominantClusterInSector(world: WorldState, nodes: SimulationNode[]): Cluster | undefined {
  const counts = new Map<string, number>()
  nodes.forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  const [clusterId, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!clusterId || count < CLAIM_NODE_THRESHOLD) return undefined
  return world.clusters.find((cluster) => cluster.id === clusterId)
}

function contendersInSector(world: WorldState, ownerId: string, nodes: SimulationNode[]) {
  const counts = new Map<string, number>()
  nodes.filter((node) => node.clusterId !== ownerId).forEach((node) => counts.set(node.clusterId, (counts.get(node.clusterId) ?? 0) + 1))
  return [...counts.entries()]
    .filter(([, count]) => count >= CONTEST_NODE_THRESHOLD)
    .sort((a, b) => b[1] - a[1])
    .map(([clusterId]) => world.clusters.find((cluster) => cluster.id === clusterId))
    .filter(Boolean) as Cluster[]
}

function canClaim(world: WorldState, sector: Sector, cluster: Cluster, nodes: SimulationNode[], rng: Rng) {
  const lead = world.nodes.find((node) => node.id === cluster.leadNodeId)
  const leadInside = lead ? contains(sector, lead.x, lead.y) : false
  const profile = getSpeciesProfile(cluster.speciesId)
  const count = nodes.filter((node) => node.clusterId === cluster.id).length
  const temperament = profile.movementStyle === 'quiet' ? -12 : profile.conflictBias * 16 + profile.allianceBias * 6
  const score = count * 18 + (leadInside ? 36 : 0) + sector.resourceDensity * 8 + temperament + cluster.speciesMomentum * 0.04
  return score >= 70 || chance(rng, Math.max(0.005, Math.min(0.08, (score - 48) / 180)))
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
    claimPressure: {},
    occupationStyle: styleFor(cluster),
  }
}

function buildClaimPressure(
  world: WorldState,
  sector: Sector,
  territory: Territory,
  contenders: Cluster[],
  nodes: SimulationNode[],
) {
  const pressure = decayClaims(territory.claimPressure)
  contenders.forEach((cluster) => {
    const count = nodes.filter((node) => node.clusterId === cluster.id).length
    const gain = occupationGain(world, sector, territory, cluster, count)
    pressure[cluster.id] = Math.min(130, (pressure[cluster.id] ?? 0) + gain)
  })
  return pressure
}

function occupationGain(world: WorldState, sector: Sector, territory: Territory, attacker: Cluster, count: number) {
  const profile = getSpeciesProfile(attacker.speciesId)
  const lead = world.nodes.find((node) => node.id === attacker.leadNodeId)
  const leadInside = lead ? contains(sector, lead.x, lead.y) : false
  const pressure = world.metrics.resourcePressure * 0.12
  const style = stylePressure(profile.movementStyle)
  const attack = count * 7 + profile.conflictBias * 16 + profile.mutationBias * 4 + pressure + style + (leadInside ? 18 : 0)
  return Math.max(1, attack - defenseScore(world, territory) * 0.2)
}

function defenseScore(world: WorldState, territory: Territory) {
  const owner = world.clusters.find((cluster) => cluster.id === territory.ownerClusterId)
  const profile = getSpeciesProfile(owner?.speciesId ?? '')
  const structure = territory.structures.includes('Watchline') ? 12 : territory.structures.includes('Recovery Buffer') ? 8 : 0
  const style = profile.movementStyle === 'rally' || profile.movementStyle === 'efficient' ? 10 : profile.movementStyle === 'quiet' ? 6 : 2
  return territory.defense + territory.stability * 0.35 + structure + style
}

function stylePressure(style: string) {
  if (style === 'raid') return 16
  if (style === 'signal') return 8
  if (style === 'adaptive') return 7
  if (style === 'long-range') return 5
  if (style === 'quiet') return -6
  return 2
}

function decayClaims(pressure: Record<string, number>) {
  return Object.fromEntries(Object.entries(pressure).map(([clusterId, value]) => [clusterId, Math.max(0, value * 0.92)]))
}

function strongestClaim(pressure: Record<string, number>) {
  const [clusterId, value] = Object.entries(pressure).sort((a, b) => b[1] - a[1])[0] ?? []
  return clusterId ? { clusterId, value } : undefined
}

function canShift(world: WorldState, territory: Territory) {
  return world.tickCount - (territory.lastShiftTick ?? 0) > 60
}

function styleFor(cluster: Cluster): OccupationStyle {
  const style = getSpeciesProfile(cluster.speciesId).movementStyle
  if (style === 'raid') return 'raid'
  if (style === 'signal') return 'treaty'
  if (style === 'adaptive') return 'assimilation'
  if (style === 'long-range' || style === 'peripheral') return 'incursion'
  return style === 'efficient' ? 'siege' : 'settlement'
}

function occupationLabel(style: OccupationStyle) {
  if (style === 'raid') return 'Raid pressure'
  if (style === 'treaty') return 'Treaty occupation'
  if (style === 'assimilation') return 'Assimilation front'
  if (style === 'incursion') return 'Border incursion'
  if (style === 'siege') return 'Slow siege'
  return 'Settlement pressure'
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

function systemEvent(type: 'territory-claim' | 'territory-contested' | 'territory-shift', message: string) {
  const at = Date.now()
  return { id: `L-${at}-${type}`, at, type, message }
}
