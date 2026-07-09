import { describe, expect, it } from 'vitest'
import { MAX_RESOURCES } from './constants'
import { createInitialWorld, tickWorld } from './engine'
import { updateTerritories } from './territory'
import type { Resource, Territory } from './types'

describe('Resource budget', () => {
  it('초기 world는 낮아진 resource cap을 사용한다', () => {
    const world = createInitialWorld('resource-budget')

    expect(world.settings.maxResources).toBe(MAX_RESOURCES)
    expect(world.resources.length).toBeLessThanOrEqual(MAX_RESOURCES)
  })

  it('기존 snapshot에 과잉 resource가 있어도 첫 tick에서 cap 이하로 정리한다', () => {
    const world = createInitialWorld('trim-overflow')
    const overflow = Array.from({ length: MAX_RESOURCES + 80 }, (_, index) => resource(index))
    const next = tickWorld({ ...world, resources: overflow, settings: { ...world.settings, maxResources: MAX_RESOURCES + 80 } }, 33)

    expect(next.settings.maxResources).toBe(MAX_RESOURCES)
    expect(next.resources.length).toBeLessThanOrEqual(MAX_RESOURCES)
  })

  it('Resource Garden은 resource cap을 넘겨 생산하지 않는다', () => {
    const world = createInitialWorld('garden-budget')
    const cluster = world.clusters[0]
    const territory = territoryFor(cluster.id, world.sectors[0].id)
    const resources = Array.from({ length: MAX_RESOURCES }, (_, index) => resource(index))
    const next = updateTerritories(
      { ...world, resources, clusters: [cluster], territories: [territory] },
      () => 0,
    )

    expect(next.resources.length).toBeLessThanOrEqual(MAX_RESOURCES)
  })
})

function territoryFor(ownerClusterId: string, sectorId: string): Territory {
  return {
    id: `T-${ownerClusterId}-${sectorId}`,
    ownerClusterId,
    sectorId,
    influence: 90,
    level: 2,
    stability: 70,
    prosperity: 40,
    resourceBias: ['dense'],
    defense: 28,
    contestedBy: [],
    structures: ['Signal Anchor', 'Resource Garden'],
    claimPressure: {},
    occupationStyle: 'settlement',
  }
}

function resource(index: number): Resource {
  return {
    id: `R-${index}`,
    x: index % 760,
    y: index % 460,
    amount: 16 + (index % 20),
    type: index % 4 === 0 ? 'rare' : 'normal',
    decayRate: 0,
    signalRadius: 48,
    nutrition: 16 + (index % 20),
    volatilityRisk: 0,
    affinityTags: ['stable'],
  }
}
