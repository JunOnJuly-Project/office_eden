import { CHRONICLE_LIMIT } from './constants'
import { climateStateForTick, climateStateForWorld } from './climate'
import { dominantTraits } from './traits'
import type { ChronicleEntry, ChronicleState, Cluster, LeaderSpotlight, SpeciesMemory, WorldMood, WorldState } from './types'

const CHRONICLE_INTERVAL_TICKS = 120

export function createInitialChronicle(): ChronicleState {
  const climate = climateStateForTick(0)
  return {
    climate,
    mood: 'settled',
    entries: [entry(0, 'quiet', 'Boot Chronicle', 'The first signals settled into the field.')],
    speciesMemories: [],
    leaderSpotlights: [],
    lastSeason: climate.season,
    lastUpdatedTick: 0,
  }
}

export function updateChronicle(world: WorldState): WorldState {
  const climate = climateStateForWorld(world)
  const mood = moodFor(world)
  const memories = world.clusters.map((cluster) => memoryFor(cluster, world))
  const spotlights = leaderSpotlightsFor(world)
  const entries = nextEntries(world, climate.season !== world.chronicle.lastSeason)
  return {
    ...world,
    chronicle: {
      climate,
      mood,
      entries,
      speciesMemories: memories,
      leaderSpotlights: spotlights,
      lastSeason: climate.season,
      lastUpdatedTick: world.tickCount,
    },
  }
}

function nextEntries(world: WorldState, didSeasonChange: boolean) {
  const shouldWrite = didSeasonChange || world.tickCount - world.chronicle.lastUpdatedTick >= CHRONICLE_INTERVAL_TICKS
  if (!shouldWrite) return world.chronicle.entries
  return [chronicleEntry(world, didSeasonChange), ...world.chronicle.entries].slice(0, CHRONICLE_LIMIT)
}

function chronicleEntry(world: WorldState, didSeasonChange: boolean): ChronicleEntry {
  if (didSeasonChange) return seasonEntry(world)
  if (world.ecology.wildUntilTick > world.tickCount && world.ecology.wildKind) return wildEntry(world)
  if (hasFeudingFaction(world)) return creatureEntry(world, 'feud')
  if (hasActiveRitual(world)) return creatureEntry(world, 'ritual')
  const leader = leaderSpotlightsFor(world)[0]
  if (leader) return entry(world.tickCount, 'growth', leader.title, `${clusterCode(world, leader.clusterId)} follows ${leader.nodeId}: ${leader.reason}.`, leader.clusterId)
  return entry(world.tickCount, 'quiet', 'Low Signal', 'The field held its shape without a major rupture.')
}

function seasonEntry(world: WorldState): ChronicleEntry {
  const climate = climateStateForWorld(world)
  const detail = `${climate.label} changed resource rhythm to ${Math.round(climate.resourceMultiplier * 100)}%.`
  const tone = climate.resourceMultiplier < 0.8 ? 'crisis' : climate.mutationPressure > 0.001 ? 'mutation' : 'growth'
  return entry(world.tickCount, tone, `${climate.label} Arrives`, detail)
}

function memoryFor(cluster: Cluster, world: WorldState): SpeciesMemory {
  const traits = dominantTraits(cluster, 1)
  return {
    clusterId: cluster.id,
    code: cluster.code,
    title: memoryTitle(cluster, world),
    pressure: pressureFor(cluster, world),
    allegiance: allegianceFor(cluster),
    scars: scarCount(cluster, world),
    motif: traits[0]?.label ?? cluster.behaviorTags[0] ?? 'Open Pattern',
    lastUpdatedTick: world.tickCount,
  }
}

function memoryTitle(cluster: Cluster, world: WorldState) {
  if (cluster.population <= 0) return 'Vanished Lineage'
  if (world.ecology.wildClusterId === cluster.id && world.ecology.wildUntilTick > world.tickCount) return wildMemoryTitle(world.ecology.wildKind)
  if (world.creature.ritualSites.some((site) => site.clusterId === cluster.id && site.expiresAtTick > world.tickCount)) return 'Ritual Keepers'
  if (world.creature.factions.some((faction) => faction.clusterId === cluster.id && faction.pressure - faction.loyalty > 18)) return 'Fractious Court'
  if (world.ecology.expansionClusterId === cluster.id && world.ecology.expansionUntilTick > world.tickCount) return 'Expansion Vanguard'
  if (cluster.variantLineages.length > 0) return 'Variant House'
  if (cluster.territoryIds.length >= 3) return 'Border Keepers'
  if (pressureFor(cluster, world) > 70) return 'Hungry Remnant'
  if (cluster.relations.some((relation) => relation.trust > 40)) return 'Pact Bearers'
  return 'Root Lineage'
}

function leaderSpotlightsFor(world: WorldState): LeaderSpotlight[] {
  return world.clusters
    .flatMap((cluster) => spotlightFor(cluster, world))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

function spotlightFor(cluster: Cluster, world: WorldState): LeaderSpotlight[] {
  const lead = world.nodes.find((node) => node.id === cluster.leadNodeId)
  if (!lead || !cluster.leadProfile) return []
  return [{
    clusterId: cluster.id,
    nodeId: lead.id,
    title: leaderTitle(lead.energy, lead.generation, cluster.variantLineages.length),
    score: Math.round(cluster.leadProfile.score),
    reason: `age ${Math.round(lead.age / 1000)}k, energy ${Math.round(lead.energy)}`,
  }]
}

function leaderTitle(energy: number, generation: number, variants: number) {
  if (variants > 0) return 'Variant Crown'
  if (energy > 120) return 'Bright Founder'
  if (generation > 4) return 'Late Heir'
  return 'Quiet Anchor'
}

function moodFor(world: WorldState): WorldMood {
  if (world.ecology.warUntilTick > world.tickCount) return 'warring'
  if (world.ecology.expansionUntilTick > world.tickCount) return 'warring'
  if (world.ecology.wildUntilTick > world.tickCount) return 'wild'
  if (hasFeudingFaction(world)) return 'warring'
  if (world.ecology.famineUntilTick > world.tickCount || world.metrics.resourcePressure > 62) return 'hungry'
  if (world.logs.some((log) => log.type === 'variant-detected' || log.type === 'assimilation-wave')) return 'volatile'
  if (world.metrics.stability < 56) return 'scarred'
  return 'settled'
}

function creatureEntry(world: WorldState, kind: 'ritual' | 'feud'): ChronicleEntry {
  if (kind === 'ritual') {
    const site = activeRitual(world)
    return entry(world.tickCount, 'growth', 'Ritual Gathering', `${clusterCode(world, site?.clusterId ?? '-')}: ${site?.kind ?? 'lead-rite'} strengthened a local memory.`, site?.clusterId, site?.sectorId)
  }
  const faction = feudingFaction(world)
  return entry(world.tickCount, 'conflict', 'Internal Feud', `${clusterCode(world, faction?.clusterId ?? '-')}: ${faction?.doctrine ?? 'challenger-ring'} pressure began splitting the lineage.`, faction?.clusterId)
}

function hasActiveRitual(world: WorldState) {
  return Boolean(activeRitual(world))
}

function hasFeudingFaction(world: WorldState) {
  return Boolean(feudingFaction(world))
}

function activeRitual(world: WorldState) {
  return world.creature.ritualSites.find((site) => site.expiresAtTick > world.tickCount && site.strength > 42)
}

function feudingFaction(world: WorldState) {
  return world.creature.factions.find((faction) => faction.pressure - faction.loyalty > 18)
}

function wildEntry(world: WorldState): ChronicleEntry {
  const cluster = world.clusters.find((item) => item.id === world.ecology.wildClusterId)
  const sector = world.sectors.find((item) => item.id === world.ecology.wildSectorId)
  return entry(world.tickCount, wildTone(world.ecology.wildKind), wildTitle(world.ecology.wildKind), `${cluster?.code ?? '-'} / ${sector?.name ?? 'open field'}: ${wildDetail(world.ecology.wildKind)}`, cluster?.id, sector?.id)
}

function wildTitle(kind: string | undefined) {
  if (kind === 'schism') return 'Schism Weather'
  if (kind === 'wild-migration') return 'Nomad Pull'
  if (kind === 'anomaly-bloom') return 'Anomaly Bloom'
  if (kind === 'resource-mutation') return 'Food Pattern Break'
  return 'Leader Frenzy'
}

function wildDetail(kind: string | undefined) {
  if (kind === 'schism') return 'a lineage split before pressure could settle'
  if (kind === 'wild-migration') return 'a sudden path opened away from home territory'
  if (kind === 'anomaly-bloom') return 'signals mutated around a local resource bloom'
  if (kind === 'resource-mutation') return 'nearby food changed its affinity pattern'
  return 'the Lead Node pulled followers into a volatile rally'
}

function wildMemoryTitle(kind: string | undefined) {
  if (kind === 'schism') return 'Splinter House'
  if (kind === 'wild-migration') return 'Nomad Pulse'
  if (kind === 'anomaly-bloom') return 'Anomaly Touched'
  if (kind === 'resource-mutation') return 'Resource Heretics'
  return 'Frenzy Court'
}

function wildTone(kind: string | undefined): ChronicleEntry['tone'] {
  return kind === 'schism' ? 'conflict' : kind === 'anomaly-bloom' || kind === 'resource-mutation' ? 'mutation' : 'crisis'
}

function pressureFor(cluster: Cluster, world: WorldState) {
  const share = cluster.population / Math.max(1, world.metrics.nodeCount)
  return Math.round(Math.min(100, world.metrics.resourcePressure + Math.max(0, 0.18 - share) * 120))
}

function allegianceFor(cluster: Cluster) {
  const trust = cluster.relations.reduce((sum, relation) => sum + Math.max(0, relation.trust), 0)
  return Math.round(Math.min(100, trust + cluster.territoryIds.length * 8))
}

function scarCount(cluster: Cluster, world: WorldState) {
  const crisisLogs = world.logs.filter((log) => log.message.includes(cluster.code) && log.type !== 'system').length
  return crisisLogs + cluster.traitStates.filter((trait) => trait.contamination > 0.2).length
}

function clusterCode(world: WorldState, clusterId: string) {
  return world.clusters.find((cluster) => cluster.id === clusterId)?.code ?? clusterId
}

function entry(tick: number, tone: ChronicleEntry['tone'], title: string, detail: string, clusterId?: string, sectorId?: string): ChronicleEntry {
  return { id: `CH-${tick}-${title}`, at: Date.now(), tick, tone, title, detail, clusterId, sectorId }
}
