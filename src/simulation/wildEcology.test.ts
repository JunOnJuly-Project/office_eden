import { describe, expect, it } from 'vitest'
import { applyDirectorEvent } from './director'
import { createInitialWorld } from './engine'
import { decideMovement } from './movement'
import { sectorCenter } from './spatial'
import { updateChronicle } from './chronicle'
import type { Sector, SimulationNode } from './types'

const zeroRng = () => 0

describe('Wild ecology events', () => {
  it('wild migration은 cluster 일부를 낯선 sector로 이동시킨다', () => {
    const world = createInitialWorld('wild-migration')
    const cluster = world.clusters[0]
    const sector = world.sectors[12]
    const nodes = manyNodes(world.nodes[0], cluster.id, cluster.color, 24)
    const next = applyDirectorEvent({ ...world, nodes }, { type: 'wild-migration', clusterId: cluster.id, sector, message: 'test migration' }, zeroRng)

    expect(next.ecology.wildKind).toBe('wild-migration')
    expect(next.nodes.filter((node) => containsNode(sector, node))).toHaveLength(24)
  })

  it('schism은 일부 node를 다른 cluster로 갈라놓는다', () => {
    const world = createInitialWorld('wild-schism')
    const source = { ...world.clusters[0], leadNodeId: 'lead' }
    const target = world.clusters[1]
    const nodes = [leadNode(world.nodes[0], source.id, source.color), ...manyNodes(world.nodes[1], source.id, source.color, 30)]
    const next = applyDirectorEvent({ ...world, nodes, clusters: [source, target] }, { type: 'schism', clusterId: source.id, targetClusterId: target.id, message: 'test schism' }, zeroRng)

    expect(next.nodes.filter((node) => node.clusterId === target.id).length).toBeGreaterThan(0)
    expect(next.nodes.find((node) => node.id === 'lead')?.clusterId).toBe(source.id)
  })

  it('anomaly bloom은 sector node를 variant로 만들고 resource를 변질시킨다', () => {
    const world = createInitialWorld('wild-anomaly')
    const sector = world.sectors[0]
    const cluster = world.clusters[2]
    const center = sectorCenter(sector)
    const nodes = manyNodes({ ...world.nodes[0], x: center.x, y: center.y }, cluster.id, cluster.color, 8)
    const next = applyDirectorEvent({ ...world, nodes, resources: [] }, { type: 'anomaly-bloom', clusterId: cluster.id, sector, message: 'test anomaly' }, zeroRng)

    expect(next.nodes.every((node) => node.isVariant)).toBe(true)
    expect(next.resources.length).toBeGreaterThan(0)
    expect(next.clusters.find((item) => item.id === cluster.id)?.traitStates.some((trait) => trait.label === 'Anomaly Sense')).toBe(true)
  })

  it('leader frenzy는 Lead Node 영향력과 chronicle mood를 흔든다', () => {
    const world = createInitialWorld('wild-leader')
    const cluster = { ...world.clusters[0], leadNodeId: 'lead' }
    const lead = leadNode(world.nodes[0], cluster.id, cluster.color)
    const next = applyDirectorEvent({ ...world, nodes: [lead], clusters: [cluster] }, { type: 'leader-frenzy', clusterId: cluster.id, message: 'test frenzy' }, zeroRng)
    const chronicled = updateChronicle(next)

    expect(next.nodes[0].influenceRadius).toBeGreaterThan(lead.influenceRadius)
    expect(chronicled.chronicle.mood).toBe('wild')
    expect(chronicled.chronicle.speciesMemories[0].title).toBe('Frenzy Court')
  })

  it('wild attraction은 대상 sector 방향의 movement를 만든다', () => {
    const world = createInitialWorld('wild-movement')
    const cluster = { ...world.clusters[0], leadNodeId: 'lead' }
    const origin = world.sectors[0]
    const target = world.sectors[1]
    const center = sectorCenter(origin)
    const node = { ...leadNode(world.nodes[0], cluster.id, cluster.color), x: center.x, y: center.y, vx: 0, vy: 0 }
    const testWorld = { ...world, clusters: [cluster], nodes: [node], resources: [], ecology: { ...world.ecology, wildKind: 'wild-migration' as const, wildClusterId: cluster.id, wildSectorId: target.id, wildUntilTick: 900 } }

    expect(decideMovement(node, testWorld, []).vector.x).toBeGreaterThan(0.2)
  })
})

function manyNodes(sample: SimulationNode, clusterId: string, color: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...sample,
    id: `wild-${index}`,
    clusterId,
    color,
    gene: { ...sample.gene, curiosity: 0.95, volatility: 0.95 },
  }))
}

function leadNode(sample: SimulationNode, clusterId: string, color: string) {
  return { ...sample, id: 'lead', clusterId, color, energy: 90, influenceRadius: 20, gene: { ...sample.gene, curiosity: 0.95, volatility: 0.95 } }
}

function containsNode(sector: Sector, node: SimulationNode) {
  return node.x >= sector.x && node.x <= sector.x + sector.width && node.y >= sector.y && node.y <= sector.y + sector.height
}
