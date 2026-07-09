import { describe, expect, it } from 'vitest'
import { WORLD_WIDTH } from './constants'
import { createInitialWorld, tickWorld } from './engine'
import { keepInsideWorldWithBounce } from './geometry'

describe('Wall avoidance', () => {
  it('왼쪽 벽을 향한 velocity는 안쪽으로 반사된다', () => {
    const motion = keepInsideWorldWithBounce(-4, 100, -1, 0)

    expect(motion.x).toBeGreaterThan(0)
    expect(motion.vx).toBeGreaterThan(0)
  })

  it('오른쪽 벽을 향한 velocity는 안쪽으로 반사된다', () => {
    const motion = keepInsideWorldWithBounce(WORLD_WIDTH + 4, 100, 1, 0)

    expect(motion.x).toBeLessThan(WORLD_WIDTH)
    expect(motion.vx).toBeLessThan(0)
  })

  it('가장자리에 붙은 node는 다음 tick에서 안쪽으로 돌아온다', () => {
    const world = createInitialWorld('wall-stuck')
    const node = { ...world.nodes[0], x: 1, y: 100, vx: -1, vy: 0, energy: 120 }
    const first = tickWorld({ ...world, nodes: [node], resources: [], territories: [] }, 33)
    const second = tickWorld({ ...first, resources: [], territories: [] }, 33)

    expect(first.nodes[0].x).toBeGreaterThan(node.x)
    expect(first.nodes[0].vx).toBeGreaterThan(0)
    expect(second.nodes[0].x).toBeGreaterThan(first.nodes[0].x)
  })
})
