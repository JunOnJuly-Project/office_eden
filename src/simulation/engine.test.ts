import { describe, expect, it } from 'vitest'
import { createInitialWorld, tickWorld } from './engine'

describe('SimulationEngine', () => {
  it('같은 seed와 tick 입력에서 결정적인 결과를 만든다', () => {
    const first = tickWorld(createInitialWorld('same-seed'), 33)
    const second = tickWorld(createInitialWorld('same-seed'), 33)

    expect(first.nodes.map((node) => [node.x, node.y, node.energy])).toEqual(
      second.nodes.map((node) => [node.x, node.y, node.energy]),
    )
  })

  it('가까운 resource를 섭취하면 energy가 증가하고 resource가 제거된다', () => {
    const world = createInitialWorld('consume')
    const node = { ...world.nodes[0], x: 100, y: 100, energy: 20, age: 0 }
    const resource = {
      id: 'R-test',
      x: 101,
      y: 101,
      amount: 30,
      type: 'normal' as const,
      decayRate: 0,
      signalRadius: 48,
      nutrition: 30,
      volatilityRisk: 0,
      affinityTags: ['stable'],
    }
    const next = tickWorld({ ...world, nodes: [node], resources: [resource] }, 33)

    expect(next.nodes[0]?.energy).toBeGreaterThan(node.energy)
    expect(next.resources.find((item) => item.id === resource.id)).toBeUndefined()
  })

  it('energy가 없거나 lifespan을 넘은 node는 termination 처리된다', () => {
    const world = createInitialWorld('terminate')
    const node = { ...world.nodes[0], energy: -1, age: 0 }
    const next = tickWorld({ ...world, nodes: [node], resources: [] }, 33)

    expect(next.nodes).toHaveLength(0)
    expect(next.metrics.terminationRate).toBeGreaterThan(0)
  })

  it('Replication 중에도 maxNodes 제한을 넘지 않는다', () => {
    const world = createInitialWorld('max-nodes')
    const nodes = world.nodes.slice(0, 3).map((node) => ({ ...node, energy: 140 }))
    const next = tickWorld({ ...world, nodes, resources: [], settings: { ...world.settings, maxNodes: 3 } }, 33)

    expect(next.nodes.length).toBeLessThanOrEqual(3)
  })
})
