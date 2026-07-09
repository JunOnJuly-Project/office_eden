import { describe, expect, it } from 'vitest'
import { createInitialWorld } from './engine'
import { appendDailySummary, updateRecords } from './records'

describe('Records', () => {
  it('가장 오래 생존한 node를 유지한다', () => {
    const world = createInitialWorld('records')
    const nodes = world.nodes.map((node, index) => ({ ...node, age: index === 0 ? 50_000 : node.age }))
    const records = updateRecords({ ...world, nodes })

    expect(records.longestActiveNode?.nodeId).toBe(nodes[0].id)
  })

  it('archive snapshot 요청 시 daily summary를 추가한다', () => {
    const world = createInitialWorld('summary')
    const next = appendDailySummary(world)

    expect(next.records.dailySummaries).toHaveLength(1)
    expect(next.records.dailySummaries[0].activeClusters).toBe(world.metrics.clusterCount)
  })
})
