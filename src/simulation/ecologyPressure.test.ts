import { describe, expect, it } from 'vitest'
import { SECTOR_COLUMNS, SECTOR_ROWS } from './constants'
import { applyDirectorEvent } from './director'
import { createInitialWorld, tickWorld } from './engine'
import { createSeededRng } from './rng'
import type { SimulationNode, WorldState } from './types'

describe('Ecology pressure', () => {
  it('세밀한 15x15 sector grid를 생성한다', () => {
    const world = createInitialWorld('sector-grid')

    expect(world.sectors).toHaveLength(SECTOR_COLUMNS * SECTOR_ROWS)
  })

  it('대기근은 resource와 node를 줄이고 famine 상태를 기록한다', () => {
    const world = crowdedWorld('great-famine')
    const next = applyDirectorEvent(
      world,
      { type: 'great-famine', sector: world.sectors[0], message: 'test famine' },
      createSeededRng('famine-event'),
    )

    expect(next.resources.length).toBeLessThan(world.resources.length)
    expect(next.nodes.length).toBeLessThan(world.nodes.length)
    expect(next.ecology.famineUntilTick).toBeGreaterThan(world.tickCount)
  })

  it('대기근 중에는 자연 resource 회복이 매우 느려진다', () => {
    const world = createInitialWorld('famine-replenish')
    const next = tickWorld({
      ...world,
      resources: [],
      ecology: { ...world.ecology, famineUntilTick: world.tickCount + 20 },
    }, 33)

    expect(next.resources.length).toBeLessThanOrEqual(4)
  })

  it('전쟁 이벤트는 crowded sector의 node를 소모한다', () => {
    const world = createInitialWorld('war-front')
    const sector = world.sectors[0]
    const nodes = Array.from({ length: 42 }, (_, index) => nodeInSector(world, index, sector.id))
    const next = applyDirectorEvent(
      { ...world, nodes, resources: [] },
      { type: 'territory-war', sector, message: 'test war' },
      createSeededRng('war-event'),
    )

    expect(next.nodes.length).toBeLessThan(nodes.length)
    expect(next.ecology.warUntilTick).toBeGreaterThan(world.tickCount)
  })

  it('resource convergence는 특정 sector에 먹이 집중 상태를 만든다', () => {
    const world = createInitialWorld('resource-pocket')
    const sector = world.sectors[12]
    const next = applyDirectorEvent(
      world,
      { type: 'resource-convergence', sector, message: 'test pocket' },
      createSeededRng('pocket-event'),
    )

    expect(next.resources.length).toBeGreaterThan(world.resources.length)
    expect(next.ecology.resourceConcentrationSectorId).toBe(sector.id)
  })
})

function crowdedWorld(seed: string): WorldState {
  const world = createInitialWorld(seed)
  const nodes = Array.from({ length: 360 }, (_, index) => ({
    ...world.nodes[index % world.nodes.length],
    id: `crowded-${index}`,
    energy: 34,
  }))
  return {
    ...world,
    nodes,
    metrics: { ...world.metrics, nodeCount: nodes.length, resourcePressure: 72 },
  }
}

function nodeInSector(world: WorldState, index: number, sectorId: string): SimulationNode {
  const sector = world.sectors.find((item) => item.id === sectorId)!
  return {
    ...world.nodes[index % world.nodes.length],
    id: `war-${index}`,
    x: sector.x + sector.width * 0.5,
    y: sector.y + sector.height * 0.5,
    energy: 42,
  }
}
