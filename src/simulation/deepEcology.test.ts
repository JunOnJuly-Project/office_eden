import { describe, expect, it } from 'vitest'
import { createInitialWorld } from './engine'
import { updateLeadership } from './leadership'
import { scoreResourceForNode } from './movement'
import { applyAssimilationWave } from './mutation'
import { createSeededRng } from './rng'
import { SPECIES_PROFILES, createNativeTrait } from './species'
import { updateTerritories } from './territory'
import { fuseTraits } from './traits'

describe('Deep Ecology', () => {
  it('8개 종족 프로필이 고유 색상과 성향을 가진다', () => {
    const colors = new Set(SPECIES_PROFILES.map((profile) => profile.color))
    const styles = new Set(SPECIES_PROFILES.map((profile) => profile.movementStyle))

    expect(SPECIES_PROFILES).toHaveLength(8)
    expect(colors.size).toBe(8)
    expect(styles.size).toBeGreaterThan(5)
  })

  it('rare 선호 종족은 가까운 normal보다 먼 rare를 더 높게 평가할 수 있다', () => {
    const world = createInitialWorld('rare-score')
    const amber = world.clusters.find((cluster) => cluster.speciesId === 'amber-peripheral')!
    const node = { ...world.nodes.find((item) => item.clusterId === amber.id)!, x: 100, y: 100 }
    const normal = resource('normal', 108, 100, 16)
    const rare = resource('rare', 135, 100, 28)
    const testWorld = { ...world, nodes: [node] }

    expect(scoreResourceForNode(node, rare, testWorld)).toBeGreaterThan(scoreResourceForNode(node, normal, testWorld))
  })

  it('가장 강하고 오래된 node를 Lead Node로 기록한다', () => {
    const world = createInitialWorld('lead-node')
    const cluster = world.clusters[0]
    const weak = { ...world.nodes[0], clusterId: cluster.id, id: 'weak', age: 100, energy: 30, leadership: 0.1 }
    const strong = { ...world.nodes[1], clusterId: cluster.id, id: 'strong', age: 80_000, energy: 140, leadership: 0.9 }
    const next = updateLeadership({ ...world, nodes: [weak, strong], clusters: [cluster] }, createSeededRng('lead'))

    expect(next.clusters[0].leadNodeId).toBe('strong')
  })

  it('Variant Lead Node는 assimilation wave로 hybrid trait을 확산시킨다', () => {
    const world = createInitialWorld('assimilation')
    const cluster = world.clusters[0]
    const variant = {
      ...world.nodes[0],
      clusterId: cluster.id,
      id: 'variant-lead',
      isVariant: true,
      variantProfile: {
        id: 'M-test',
        kind: 'leader-induced' as const,
        label: 'Leader Tracking',
        traitIds: ['Leader Tracking'],
        intensity: 1,
        assimilationRate: 100,
      },
    }
    const next = applyAssimilationWave(
      { ...world, nodes: [variant], clusters: [{ ...cluster, leadNodeId: variant.id }] },
      createSeededRng('wave'),
    )

    expect(next.clusters[0].traitStates.some((trait) => trait.label === 'Leader Tracking' && trait.source === 'hybrid')).toBe(true)
  })

  it('Lead Node와 밀도가 충분하면 Territory Claim을 생성한다', () => {
    const world = createInitialWorld('territory')
    const cluster = world.clusters[0]
    const sector = world.sectors[0]
    const nodes = world.nodes.slice(0, 14).map((node, index) => ({
      ...node,
      id: `claim-${index}`,
      clusterId: cluster.id,
      x: sector.x + 20 + index,
      y: sector.y + 20 + index,
    }))
    const next = updateTerritories(
      { ...world, nodes, clusters: [{ ...cluster, leadNodeId: nodes[0].id }], territories: [] },
      createSeededRng('territory'),
    )

    expect(next.territories[0]?.ownerClusterId).toBe(cluster.id)
    expect(next.sectors[0].territoryId).toBe(next.territories[0].id)
  })

  it('궁합 좋은 trait은 hybrid trait으로 융화된다', () => {
    const world = createInitialWorld('fusion')
    const cluster = {
      ...world.clusters[0],
      traitStates: [createNativeTrait('Rallying'), createNativeTrait('Shared Routing', 'allied')],
    }
    const next = fuseTraits(cluster, 'Rallying', 'Shared Routing', 'Coordinated Rally')

    expect(next.traitStates.some((trait) => trait.label === 'Coordinated Rally' && trait.source === 'hybrid')).toBe(true)
  })
})

function resource(type: 'normal' | 'dense' | 'unstable' | 'rare', x: number, y: number, amount: number) {
  return {
    id: `R-${type}`,
    x,
    y,
    amount,
    type,
    decayRate: 0,
    signalRadius: type === 'rare' ? 92 : 48,
    nutrition: amount,
    volatilityRisk: 0,
    affinityTags: [type],
  }
}
