import { distanceSquared } from './geometry'
import { sectorForPoint } from './spatial'
import { awardTraitXp, contaminateTrait } from './traits'
import type {
  ActivityLogEntry,
  Cluster,
  ClusterMemory,
  CreatureBehaviorState,
  CreatureDrive,
  CreatureRole,
  Faction,
  FactionDoctrine,
  NodeBehaviorState,
  RitualKind,
  RitualSite,
  ScentKind,
  ScentTrail,
  Sector,
  SimulationNode,
  WorldState,
} from './types'
import type { Rng } from './rng'

const SCENT_LIFETIME_TICKS = 520
const RITUAL_LIFETIME_TICKS = 420
const MAX_SCENTS = 80
const MAX_FACTIONS = 24
const MAP_LIMIT = 16

export function createInitialCreatureBehavior(): CreatureBehaviorState {
  return { nodeStates: {}, memories: {}, scentTrails: [], factions: [], ritualSites: [], lastUpdatedTick: 0 }
}

export function updateCreatureBehavior(world: WorldState, rng: Rng): WorldState {
  const memories = updateMemories(world)
  const scentTrails = updateScentTrails(world, memories)
  const factions = updateFactions(world, rng)
  const ritualSites = updateRitualSites(world)
  const nodeStates = updateNodeStates(world, memories, factions)
  return { ...world, creature: { nodeStates, memories, scentTrails, factions, ritualSites, lastUpdatedTick: world.tickCount } }
}

export function applyCreatureEvent(world: WorldState, type: 'ritual-gathering' | 'internal-feud', rng: Rng) {
  return type === 'ritual-gathering' ? applyRitualGathering(world) : applyInternalFeud(world, rng)
}

export function shouldCreatureEvent(world: WorldState, rng: Rng) {
  if (activeRitual(world) && rng() < 0.28) return 'ritual-gathering'
  if (feudingFaction(world) && rng() < feudChance(world)) return 'internal-feud'
  return undefined
}

export function creatureEventMessage(world: WorldState, type: 'ritual-gathering' | 'internal-feud') {
  const ritual = activeRitual(world)
  const faction = feudingFaction(world)
  if (type === 'ritual-gathering') return `Cluster ${clusterCode(world, ritual?.clusterId)} gathered around a ritual site.`
  return `Internal feud rose inside Cluster ${clusterCode(world, faction?.clusterId)}.`
}

export function behaviorFor(world: WorldState, nodeId: string) {
  return world.creature.nodeStates[nodeId]
}

export function memoryFor(world: WorldState, clusterId: string) {
  return world.creature.memories[clusterId]
}

export function activeCreatureScent(world: WorldState, kind: ScentKind, sectorId: string, clusterId?: string) {
  return world.creature.scentTrails
    .filter((trail) => trail.kind === kind && trail.sectorId === sectorId && trail.expiresAtTick > world.tickCount)
    .filter((trail) => !clusterId || !trail.clusterId || trail.clusterId === clusterId)
    .reduce((sum, trail) => sum + trail.strength, 0)
}

function updateNodeStates(world: WorldState, memories: Record<string, ClusterMemory>, factions: Faction[]) {
  const grouped = nodesByCluster(world.nodes)
  return Object.fromEntries(world.nodes.map((node) => [node.id, nodeBehavior(node, world, memories[node.clusterId], grouped.get(node.clusterId) ?? [], factions)]))
}

function nodeBehavior(node: SimulationNode, world: WorldState, memory: ClusterMemory | undefined, siblings: SimulationNode[], factions: Faction[]): NodeBehaviorState {
  const cluster = world.clusters.find((item) => item.id === node.clusterId)
  const role = roleFor(node, cluster, siblings, world)
  const drive = driveFor(node, role, world, memory, cluster)
  const faction = factionFor(node, factions)
  return {
    nodeId: node.id,
    drive,
    driveIntensity: driveIntensity(node, drive, world),
    role,
    bondNodeId: bondFor(node, siblings),
    factionId: faction?.id,
    targetSectorId: targetSectorFor(node, drive, role, world, memory),
    targetClusterId: targetClusterFor(node, drive, world, memory),
    lastUpdatedTick: world.tickCount,
  }
}

function roleFor(node: SimulationNode, cluster: Cluster | undefined, siblings: SimulationNode[], world: WorldState): CreatureRole {
  if (node.id === cluster?.leadNodeId || node.age > 38_000) return 'elder'
  if (node.isVariant || node.variantProfile) return 'strange'
  if (node.energy < 34) return 'forager'
  if (isChallenger(node, cluster, world)) return 'challenger'
  if (cluster?.territoryIds.length && stableHash(node.id) % 100 < 18) return 'guard'
  if (node.gene.aggression > 0.58) return 'raider'
  if (node.gene.curiosity > 0.72 || stableHash(node.id) % 11 === 0) return 'scout'
  if (siblings.length > 18 && stableHash(node.id) % 9 === 0) return 'carrier'
  if (stableHash(node.id) % 17 === 0) return 'exile'
  return 'follower'
}

function driveFor(node: SimulationNode, role: CreatureRole, world: WorldState, memory: ClusterMemory | undefined, cluster: Cluster | undefined): CreatureDrive {
  if (node.energy < 42 || world.metrics.resourcePressure > 68) return 'hunger'
  if (world.ecology.warUntilTick > world.tickCount || currentFear(node, world, memory) > 46) return 'fear'
  if (role === 'challenger') return 'dominance'
  if (role === 'raider' && strongestMapKey(memory?.grudges)) return 'revenge'
  if (canSeekSpawn(node, world)) return 'spawn'
  if (role === 'guard' || role === 'elder') return 'rest'
  if (role === 'scout' || role === 'exile') return role === 'exile' ? 'wanderlust' : 'curiosity'
  if (cluster?.leadNodeId && node.id !== cluster.leadNodeId) return 'belonging'
  return stableHash(`${node.id}:${world.clock.cycle}`) % 5 === 0 ? 'curiosity' : 'rest'
}

function driveIntensity(node: SimulationNode, drive: CreatureDrive, world: WorldState) {
  if (drive === 'hunger') return clamp((72 - node.energy) / 60 + world.metrics.resourcePressure / 180, 0.3, 1)
  if (drive === 'fear') return clamp(0.45 + (100 - world.metrics.stability) / 120, 0.35, 1)
  if (drive === 'dominance' || drive === 'revenge') return clamp(node.gene.aggression + 0.24, 0.35, 1)
  if (drive === 'spawn') return clamp(node.gene.replication + node.energy / 180, 0.35, 1)
  if (drive === 'curiosity' || drive === 'wanderlust') return clamp(node.gene.curiosity + 0.12, 0.35, 1)
  return clamp(node.gene.cohesion + 0.18, 0.28, 1)
}

function updateMemories(world: WorldState) {
  return Object.fromEntries(world.clusters.map((cluster) => [cluster.id, clusterMemory(cluster, world)]))
}

function clusterMemory(cluster: Cluster, world: WorldState): ClusterMemory {
  const previous = world.creature.memories[cluster.id] ?? emptyMemory(cluster.id, world.tickCount)
  return {
    clusterId: cluster.id,
    sectorAffinities: limitedMap(mergeMaps(decayMap(previous.sectorAffinities, 0.92), affinitySignals(cluster))),
    sectorFears: limitedMap(mergeMaps(decayMap(previous.sectorFears, 0.9), fearSignals(world))),
    grudges: limitedMap(mergeMaps(decayMap(previous.grudges, 0.94), grudgeSignals(cluster))),
    sanctuaries: limitedMap(mergeMaps(decayMap(previous.sanctuaries, 0.93), sanctuarySignals(cluster, world))),
    lastUpdatedTick: world.tickCount,
  }
}

function updateScentTrails(world: WorldState, memories: Record<string, ClusterMemory>) {
  const old = world.creature.scentTrails
    .map((trail) => ({ ...trail, strength: trail.strength * 0.9 }))
    .filter((trail) => trail.strength > 1 && trail.expiresAtTick > world.tickCount)
  return [...old, ...newScentTrails(world, memories)]
    .sort((a, b) => b.strength - a.strength)
    .slice(0, MAX_SCENTS)
}

function newScentTrails(world: WorldState, memories: Record<string, ClusterMemory>) {
  return [
    ...foodScents(world),
    ...fearScents(world),
    ...homeScents(world),
    ...warScents(world),
    ...ritualScents(world, memories),
  ]
}

function updateFactions(world: WorldState, rng: Rng) {
  const previous = world.creature.factions.filter((faction) => world.nodes.some((node) => node.id === faction.leaderNodeId))
  const next = world.clusters.flatMap((cluster) => factionsForCluster(cluster, world, previous, rng))
  return next.sort((a, b) => b.pressure - a.pressure).slice(0, MAX_FACTIONS)
}

function factionsForCluster(cluster: Cluster, world: WorldState, previous: Faction[], rng: Rng) {
  const nodes = world.nodes.filter((node) => node.clusterId === cluster.id)
  if (nodes.length < 18) return previous.filter((faction) => faction.clusterId === cluster.id)
  const leaders = factionLeaders(cluster, nodes, rng).slice(0, 2)
  return leaders.map((leader, index) => factionFromLeader(cluster, leader, nodes, world, previous, index))
}

function updateRitualSites(world: WorldState) {
  const old = world.creature.ritualSites.filter((site) => site.expiresAtTick > world.tickCount)
  return [...old, ...newRitualSites(world)].sort((a, b) => b.strength - a.strength).slice(0, 16)
}

function newRitualSites(world: WorldState): RitualSite[] {
  return world.clusters.flatMap((cluster) => {
    const lead = world.nodes.find((node) => node.id === cluster.leadNodeId)
    if (!lead) return []
    const sector = sectorForPoint(world, lead.x, lead.y)
    if (!sector || followersNearLead(cluster, lead, world) < 6) return []
    return [ritualSite(cluster, lead, sector, world)]
  })
}

function applyRitualGathering(world: WorldState): WorldState {
  const site = activeRitual(world)
  if (!site) return world
  return {
    ...world,
    clusters: world.clusters.map((cluster) => cluster.id === site.clusterId ? awardTraitXp(cluster, ritualTrait(site.kind), site.strength * 0.6, 'learned') : cluster),
  }
}

function applyInternalFeud(world: WorldState, rng: Rng): WorldState {
  const faction = feudingFaction(world)
  if (!faction) return world
  return {
    ...world,
    nodes: feudNodes(world.nodes, faction, rng),
    clusters: world.clusters.map((cluster) => cluster.id === faction.clusterId ? contaminateTrait(cluster, 'Faction Scar', faction.pressure * 0.28) : cluster),
  }
}

function feudNodes(nodes: SimulationNode[], faction: Faction, rng: Rng) {
  const members = new Set(faction.memberNodeIds)
  return nodes.map((node) => {
    if (!members.has(node.id) || rng() > 0.34) return node
    return { ...node, energy: Math.max(8, node.energy - 14), state: 'avoid' as const }
  })
}

function foodScents(world: WorldState): ScentTrail[] {
  return topSectors(world.sectors, (sector) => sector.resourceDensity).slice(0, 8)
    .filter((sector) => sector.resourceDensity > 1.18)
    .map((sector) => scent('food', sector.id, world, sector.resourceDensity * 22))
}

function fearScents(world: WorldState): ScentTrail[] {
  const crisis = world.ecology.famineUntilTick > world.tickCount || world.ecology.warUntilTick > world.tickCount
  if (!crisis) return []
  return topSectors(world.sectors, (sector) => sector.nodeDensity + sector.ambientRisk).slice(0, 5)
    .map((sector) => scent('fear', sector.id, world, 34 + sector.ambientRisk * 24))
}

function homeScents(world: WorldState): ScentTrail[] {
  return world.territories
    .filter((territory) => territory.level >= 2 || territory.stability > 72)
    .slice(0, 12)
    .map((territory) => scent('home', territory.sectorId, world, 18 + territory.level * 8, territory.ownerClusterId))
}

function warScents(world: WorldState): ScentTrail[] {
  return world.territories
    .filter((territory) => territory.contestedBy.length > 0)
    .map((territory) => scent('war', territory.sectorId, world, 34 + territory.contestedBy.length * 12, territory.ownerClusterId, territory.contestedBy[0]))
}

function ritualScents(world: WorldState, memories: Record<string, ClusterMemory>): ScentTrail[] {
  return world.creature.ritualSites
    .filter((site) => site.expiresAtTick > world.tickCount && memories[site.clusterId])
    .map((site) => scent('ritual', site.sectorId, world, site.strength, site.clusterId))
}

function affinitySignals(cluster: Cluster) {
  return cluster.dominantSectors.reduce((signals, sectorId, index) => ({ ...signals, [sectorId]: 28 - index * 6 }), {} as Record<string, number>)
}

function fearSignals(world: WorldState) {
  const war = world.ecology.warUntilTick > world.tickCount ? topSectors(world.sectors, (sector) => sector.nodeDensity).slice(0, 3) : []
  return war.reduce((signals, sector) => ({ ...signals, [sector.id]: 36 + sector.ambientRisk * 16 }), {} as Record<string, number>)
}

function grudgeSignals(cluster: Cluster) {
  return Object.fromEntries(cluster.relations.filter((relation) => relation.pressure > 20).map((relation) => [relation.clusterId, relation.pressure]))
}

function sanctuarySignals(cluster: Cluster, world: WorldState) {
  return Object.fromEntries(cluster.territoryIds.flatMap((territoryId) => {
    const territory = world.territories.find((item) => item.id === territoryId)
    return territory ? [[territory.sectorId, 28 + territory.level * 10]] : []
  }))
}

function targetSectorFor(node: SimulationNode, drive: CreatureDrive, role: CreatureRole, world: WorldState, memory: ClusterMemory | undefined) {
  if (drive === 'fear') return strongestMapKey(memory?.sectorFears)
  if (drive === 'rest' || drive === 'belonging' || role === 'guard') return strongestMapKey(memory?.sanctuaries)
  if (drive === 'hunger') return foodTargetSector(world, memory)
  if (drive === 'revenge' || drive === 'dominance') return enemyTargetSector(world, targetClusterFor(node, drive, world, memory))
  if (drive === 'spawn') return strongestMapKey(memory?.sanctuaries) ?? strongestMapKey(memory?.sectorAffinities)
  return curiositySector(world, node)
}

function targetClusterFor(node: SimulationNode, drive: CreatureDrive, world: WorldState, memory: ClusterMemory | undefined) {
  if (drive === 'revenge' || drive === 'dominance') return strongestMapKey(memory?.grudges) ?? weakestEnemy(world, node.clusterId)?.id
  return undefined
}

function foodTargetSector(world: WorldState, memory: ClusterMemory | undefined) {
  const scent = strongestScent(world, 'food')
  return scent?.sectorId ?? strongestMapKey(memory?.sectorAffinities)
}

function enemyTargetSector(world: WorldState, clusterId: string | undefined) {
  const cluster = world.clusters.find((item) => item.id === clusterId)
  const territoryId = cluster?.territoryIds[0]
  return world.territories.find((territory) => territory.id === territoryId)?.sectorId
}

function curiositySector(world: WorldState, node: SimulationNode) {
  if (world.sectors.length === 0) return undefined
  const index = stableHash(`${node.id}:${world.clock.cycle}`) % world.sectors.length
  return world.sectors[index].id
}

function currentFear(node: SimulationNode, world: WorldState, memory: ClusterMemory | undefined) {
  const sector = sectorForPoint(world, node.x, node.y)
  return sector ? memory?.sectorFears[sector.id] ?? 0 : 0
}

function canSeekSpawn(node: SimulationNode, world: WorldState) {
  return node.energy > 92 && world.metrics.nodeCount < world.settings.maxNodes * 0.92
}

function isChallenger(node: SimulationNode, cluster: Cluster | undefined, world: WorldState) {
  const lead = world.nodes.find((item) => item.id === cluster?.leadNodeId)
  return Boolean(lead && node.id !== lead.id && node.energy > lead.energy * 0.96 && node.leadership > lead.leadership * 0.9)
}

function bondFor(node: SimulationNode, siblings: SimulationNode[]) {
  const close = siblings.filter((item) => item.id !== node.id && distanceSquared(item.x, item.y, node.x, node.y) < 38 ** 2)
  return close.sort((a, b) => distanceSquared(node.x, node.y, a.x, a.y) - distanceSquared(node.x, node.y, b.x, b.y))[0]?.id
}

function factionFor(node: SimulationNode, factions: Faction[]) {
  return factions.find((faction) => faction.memberNodeIds.includes(node.id))
}

function factionLeaders(cluster: Cluster, nodes: SimulationNode[], rng: Rng) {
  return [...nodes]
    .filter((node) => node.id !== cluster.leadNodeId)
    .sort((a, b) => b.leadership + b.energy * 0.01 - (a.leadership + a.energy * 0.01) || rng() - 0.5)
}

function factionFromLeader(cluster: Cluster, leader: SimulationNode, nodes: SimulationNode[], world: WorldState, previous: Faction[], index: number): Faction {
  const old = previous.find((faction) => faction.leaderNodeId === leader.id)
  const doctrine = old?.doctrine ?? doctrineFor(leader, cluster, index)
  const members = factionMembers(leader, nodes)
  return {
    id: old?.id ?? `F-${cluster.id}-${leader.id}`,
    clusterId: cluster.id,
    leaderNodeId: leader.id,
    doctrine,
    memberNodeIds: members.map((node) => node.id),
    pressure: factionPressure(leader, cluster, members, world),
    loyalty: factionLoyalty(leader, cluster),
    createdAtTick: old?.createdAtTick ?? world.tickCount,
  }
}

function factionMembers(leader: SimulationNode, nodes: SimulationNode[]) {
  return nodes
    .filter((node) => distanceSquared(node.x, node.y, leader.x, leader.y) < 72 ** 2 || stableHash(node.id + leader.id) % 100 < 18)
    .slice(0, 24)
}

function doctrineFor(leader: SimulationNode, cluster: Cluster, index: number): FactionDoctrine {
  if (leader.isVariant) return 'splinter-pact'
  if (leader.gene.aggression > 0.58) return 'challenger-ring'
  if (leader.gene.curiosity > 0.7) return 'wander-cult'
  if (cluster.territoryIds.length > 3) return 'border-guard'
  return index === 0 ? 'leader-loyal' : 'hunger-band'
}

function factionPressure(leader: SimulationNode, cluster: Cluster, members: SimulationNode[], world: WorldState) {
  const contest = leader.id === cluster.leadNodeId ? 0 : leader.leadership * 26
  return Math.round(contest + members.length * 2.2 + world.metrics.resourcePressure * 0.28)
}

function factionLoyalty(leader: SimulationNode, cluster: Cluster) {
  return Math.round(clamp(cluster.speciesMomentum * 0.04 + leader.gene.cohesion * 60, 8, 100))
}

function ritualSite(cluster: Cluster, lead: SimulationNode, sector: Sector, world: WorldState): RitualSite {
  const kind = ritualKind(cluster, world)
  return {
    id: `RIT-${cluster.id}-${sector.id}-${world.clock.cycle}`,
    kind,
    sectorId: sector.id,
    clusterId: cluster.id,
    strength: ritualStrength(cluster, lead),
    expiresAtTick: world.tickCount + RITUAL_LIFETIME_TICKS,
    leadNodeId: lead.id,
  }
}

function ritualKind(cluster: Cluster, world: WorldState): RitualKind {
  if (world.metrics.resourcePressure > 58) return 'hunger-dance'
  if (cluster.variantLineages.length > 0) return 'mutation-vigil'
  if (world.ecology.warUntilTick > world.tickCount) return 'border-oath'
  if (cluster.traitStates.some((trait) => trait.contamination > 24)) return 'mourning-field'
  return 'lead-rite'
}

function ritualStrength(cluster: Cluster, lead: SimulationNode) {
  return Math.round(clamp(cluster.population * 1.2 + lead.energy * 0.22 + cluster.speciesMomentum * 0.08, 12, 100))
}

function followersNearLead(cluster: Cluster, lead: SimulationNode, world: WorldState) {
  return world.nodes.filter((node) => node.clusterId === cluster.id && distanceSquared(node.x, node.y, lead.x, lead.y) < lead.influenceRadius ** 2).length
}

function activeRitual(world: WorldState) {
  return world.creature.ritualSites.find((site) => site.expiresAtTick > world.tickCount && site.strength > 42)
}

function feudingFaction(world: WorldState) {
  return world.creature.factions.find((faction) => faction.pressure - faction.loyalty > 18)
}

function feudChance(world: WorldState) {
  return clamp((100 - world.metrics.stability) / 140 + world.metrics.resourcePressure / 220, 0.08, 0.42)
}

function ritualTrait(kind: RitualKind) {
  if (kind === 'hunger-dance') return 'Famine Rite'
  if (kind === 'mutation-vigil') return 'Mutation Vigil'
  if (kind === 'border-oath') return 'Border Oath'
  if (kind === 'mourning-field') return 'Mourning Memory'
  return 'Ritual Memory'
}

function scent(kind: ScentKind, sectorId: string, world: WorldState, strength: number, clusterId?: string, targetClusterId?: string): ScentTrail {
  return { id: `${kind}-${sectorId}-${clusterId ?? 'all'}-${world.tickCount}`, kind, sectorId, clusterId, targetClusterId, strength, expiresAtTick: world.tickCount + SCENT_LIFETIME_TICKS }
}

function topSectors(sectors: Sector[], score: (sector: Sector) => number) {
  return [...sectors].sort((a, b) => score(b) - score(a))
}

function strongestScent(world: WorldState, kind: ScentKind) {
  return world.creature.scentTrails
    .filter((trail) => trail.kind === kind && trail.expiresAtTick > world.tickCount)
    .sort((a, b) => b.strength - a.strength)[0]
}

function weakestEnemy(world: WorldState, clusterId: string) {
  return world.clusters.filter((cluster) => cluster.id !== clusterId && cluster.population > 0).sort((a, b) => a.population - b.population)[0]
}

function nodesByCluster(nodes: SimulationNode[]) {
  return nodes.reduce((map, node) => map.set(node.clusterId, [...(map.get(node.clusterId) ?? []), node]), new Map<string, SimulationNode[]>())
}

function emptyMemory(clusterId: string, tick: number): ClusterMemory {
  return { clusterId, sectorAffinities: {}, sectorFears: {}, grudges: {}, sanctuaries: {}, lastUpdatedTick: tick }
}

function decayMap(map: Record<string, number>, factor: number) {
  return Object.fromEntries(Object.entries(map).map(([key, value]) => [key, value * factor] as const).filter((entry) => entry[1] > 1))
}

function mergeMaps(first: Record<string, number>, second: Record<string, number>) {
  return Object.entries(second).reduce((map, [key, value]) => ({ ...map, [key]: (map[key] ?? 0) + value }), { ...first })
}

function limitedMap(map: Record<string, number>) {
  return Object.fromEntries(Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, MAP_LIMIT))
}

function strongestMapKey(map: Record<string, number> | undefined) {
  return Object.entries(map ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0]
}

function clusterCode(world: WorldState, clusterId: string | undefined) {
  return world.clusters.find((cluster) => cluster.id === clusterId)?.code ?? '-'
}

function stableHash(value: string) {
  return [...value].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function creatureEventLog(type: 'ritual-gathering' | 'internal-feud', message: string): ActivityLogEntry {
  const at = Date.now()
  return { id: `L-${at}-${type}`, at, type, message }
}
