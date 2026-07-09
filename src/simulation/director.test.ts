import { describe, expect, it } from 'vitest'
import { evaluateDirector } from './director'
import { createInitialWorld } from './engine'
import { createSeededRng } from './rng'

describe('Director', () => {
  it('population이 0인 cluster를 deprecation 후보로 올린다', () => {
    const world = createInitialWorld('deprecation')
    const clusters = [{ ...world.clusters[0], population: 0 }]
    const candidate = evaluateDirector({ ...world, clusters }, createSeededRng('director'))

    expect(candidate?.type).toBe('cluster-deprecation')
  })

  it('dominance가 높으면 dominant cluster 이벤트를 만든다', () => {
    const world = createInitialWorld('dominant')
    const clusters = world.clusters.map((cluster, index) => ({ ...cluster, population: index === 0 ? 100 : 5 }))
    const candidate = evaluateDirector({ ...world, clusters, metrics: { ...world.metrics, dominance: 72 } }, createSeededRng('director'))

    expect(candidate?.type).toBe('dominant-cluster')
  })
})
