import { describe, expect, it } from 'vitest'
import { PAIR_SPAWN_COOLDOWN_TICKS, SECTOR_COLUMNS, SECTOR_ROWS } from './constants'
import { applyDirectorEvent } from './director'
import { createInitialWorld, tickWorld } from './engine'
import { updateLeadership } from './leadership'
import { scoreResourceForNode } from './movement'
import { createSeededRng } from './rng'
import { updateTerritories } from './territory'
import type { Resource, Territory } from './types'

describe('Ecology dynamics', () => {
  it('32x20 sector grid를 생성한다', () => {
    const world = createInitialWorld('fine-sector-grid')

    expect(world.sectors).toHaveLength(SECTOR_COLUMNS * SECTOR_ROWS)
  })

  it('기존 Lead Node가 살아 있으면 더 강한 node가 있어도 유지한다', () => {
    const world = createInitialWorld('sticky-lead')
    const cluster = { ...world.clusters[0], leadNodeId: 'weak', leadProfile: { nodeId: 'weak', score: 1, since: 10, reason: 'test' } }
    const weak = { ...world.nodes[0], clusterId: cluster.id, id: 'weak', age: 100, energy: 28, leadership: 0.1 }
    const strong = { ...world.nodes[1], clusterId: cluster.id, id: 'strong', age: 90_000, energy: 140, leadership: 0.95 }
    const next = updateLeadership({ ...world, nodes: [weak, strong], clusters: [cluster] }, createSeededRng('sticky-lead'))

    expect(next.clusters[0].leadNodeId).toBe('weak')
  })

  it('node는 나이만으로 자연사하지 않는다', () => {
    const world = createInitialWorld('no-natural-death')
    const old = { ...world.nodes[0], age: 999_999, energy: 120 }
    const next = tickWorld({ ...world, nodes: [old], resources: [] }, 33)

    expect(next.nodes.some((node) => node.id === old.id)).toBe(true)
  })

  it('인접한 같은 cluster 두 node 사이에서만 child가 생성된다', () => {
    const world = createInitialWorld('pair-spawn')
    const cluster = world.clusters[0]
    const first = { ...world.nodes[0], clusterId: cluster.id, x: 120, y: 120, energy: 140, lastSpawnTick: -PAIR_SPAWN_COOLDOWN_TICKS }
    const second = { ...world.nodes[1], clusterId: cluster.id, x: 128, y: 122, energy: 140, lastSpawnTick: -PAIR_SPAWN_COOLDOWN_TICKS }
    const next = tickWorld({ ...world, tickCount: PAIR_SPAWN_COOLDOWN_TICKS, nodes: [first, second], resources: [], settings: { ...world.settings, maxNodes: 3 } }, 33)

    expect(next.nodes).toHaveLength(3)
    expect(next.nodes.find((node) => node.parentIds.length === 2)).toBeTruthy()
  })

  it('defection wave는 우두머리를 제외한 일부 node를 약한 cluster로 이동시킨다', () => {
    const world = createInitialWorld('defection-wave')
    const source = { ...world.clusters[0], leadNodeId: 'source-lead', population: 80 }
    const target = { ...world.clusters[1], population: 2 }
    const nodes = Array.from({ length: 80 }, (_, index) => ({
      ...world.nodes[index % world.nodes.length],
      id: index === 0 ? 'source-lead' : `source-${index}`,
      clusterId: source.id,
      color: source.color,
    }))
    const next = applyDirectorEvent(
      { ...world, nodes, clusters: [source, target, ...world.clusters.slice(2)], metrics: { ...world.metrics, dominance: 88 } },
      { type: 'defection-wave', clusterId: source.id, targetClusterId: target.id, message: 'test defection' },
      createSeededRng('defection-event'),
    )

    expect(next.nodes.some((node) => node.clusterId === target.id)).toBe(true)
    expect(next.nodes.find((node) => node.id === 'source-lead')?.clusterId).toBe(source.id)
  })

  it('영토 점령은 즉시 변경되지 않고 claim pressure를 누적한다', () => {
    const world = createInitialWorld('claim-pressure')
    const owner = world.clusters[0]
    const attacker = world.clusters[4]
    const sector = world.sectors[0]
    const territory = territoryFor(owner.id, sector.id)
    const nodes = Array.from({ length: 4 }, (_, index) => ({
      ...world.nodes[index],
      id: `attacker-${index}`,
      clusterId: attacker.id,
      x: sector.x + sector.width * 0.5,
      y: sector.y + sector.height * 0.5,
    }))
    const next = updateTerritories({ ...world, nodes, territories: [territory] }, createSeededRng('claim-pressure'))

    expect(next.territories[0].ownerClusterId).toBe(owner.id)
    expect(next.territories[0].claimPressure[attacker.id]).toBeGreaterThan(0)
  })

  it('자기 영토 가까운 resource를 더 높게 평가한다', () => {
    const world = createInitialWorld('home-resource')
    const cluster = world.clusters[0]
    const sector = world.sectors[0]
    const node = { ...world.nodes[0], clusterId: cluster.id, x: sector.x + 4, y: sector.y + 4 }
    const testWorld = { ...world, nodes: [node], territories: [territoryFor(cluster.id, sector.id)] }
    const near = resource('dense', sector.x + sector.width * 0.5, sector.y + sector.height * 0.5)
    const far = resource('dense', world.sectors.at(-1)!.x, world.sectors.at(-1)!.y)

    expect(scoreResourceForNode(node, near, testWorld)).toBeGreaterThan(scoreResourceForNode(node, far, testWorld))
  })
})

function territoryFor(ownerClusterId: string, sectorId: string): Territory {
  return {
    id: `T-${ownerClusterId}-${sectorId}`,
    ownerClusterId,
    sectorId,
    influence: 70,
    level: 1,
    stability: 70,
    prosperity: 40,
    resourceBias: ['dense'],
    defense: 28,
    contestedBy: [],
    structures: ['Signal Anchor'],
    claimPressure: {},
    occupationStyle: 'settlement',
  }
}

function resource(type: Resource['type'], x: number, y: number): Resource {
  return {
    id: `R-${type}-${x}-${y}`,
    x,
    y,
    amount: 24,
    type,
    decayRate: 0,
    signalRadius: 96,
    nutrition: 24,
    volatilityRisk: 0,
    affinityTags: [type],
  }
}
