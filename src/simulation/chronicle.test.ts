import { describe, expect, it } from 'vitest'
import { SEASON_DURATION_TICKS } from './constants'
import { updateChronicle } from './chronicle'
import { createInitialWorld } from './engine'
import { resourceTargetFor } from './ecology'

describe('Autonomous chronicle', () => {
  it('초기 world는 climate와 boot chronicle을 가진다', () => {
    const world = createInitialWorld('chronicle-boot')

    expect(world.schemaVersion).toBe(9)
    expect(world.chronicle.climate.label).toBe('Bloom')
    expect(world.chronicle.entries[0].title).toBe('Boot Chronicle')
  })

  it('season이 바뀌면 chronicle entry를 남긴다', () => {
    const world = createInitialWorld('season-shift')
    const shifted = updateChronicle({ ...world, tickCount: SEASON_DURATION_TICKS })

    expect(shifted.chronicle.climate.label).toBe('Dry Spell')
    expect(shifted.chronicle.entries[0].title).toBe('Dry Spell Arrives')
  })

  it('건기 climate는 resource target을 낮춘다', () => {
    const world = createInitialWorld('climate-resource')
    const dry = { ...world, tickCount: SEASON_DURATION_TICKS }

    expect(resourceTargetFor(dry)).toBeLessThan(resourceTargetFor(world))
  })

  it('Lead Node가 있으면 spotlight가 생성된다', () => {
    const world = createInitialWorld('leader-spotlight')
    const lead = { ...world.nodes[0], id: 'lead-1', energy: 132 }
    const cluster = { ...world.clusters[0], leadNodeId: lead.id, leadProfile: { nodeId: lead.id, score: 180, since: 1, reason: 'test' } }
    const next = updateChronicle({ ...world, nodes: [lead], clusters: [cluster] })

    expect(next.chronicle.leaderSpotlights[0].title).toBe('Bright Founder')
    expect(next.chronicle.leaderSpotlights[0].nodeId).toBe('lead-1')
  })
})
