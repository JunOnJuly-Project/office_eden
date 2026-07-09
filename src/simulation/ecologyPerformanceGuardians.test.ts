import { describe, expect, it } from 'vitest'
import { createInitialWorld } from './engine'
import { resolveInteractions } from './interaction'
import { decideMovement } from './movement'
import { updateTerritories } from './territory'
import { contaminateTrait } from './traits'
import type { Territory } from './types'

describe('Ecology performance guardians', () => {
  it('먹이가 없으면 node는 배정된 영토 guard post 방향으로 돌아간다', () => {
    const world = createInitialWorld('guard-post')
    const cluster = world.clusters[0]
    const sector = world.sectors[0]
    const node = { ...world.nodes[0], clusterId: cluster.id, x: 730, y: 430, vx: 0.1, vy: 0.1 }
    const testWorld = { ...world, nodes: [node], resources: [], territories: [territoryFor(cluster.id, sector.id)] }
    const decision = decideMovement(node, testWorld, [])

    expect(decision.vector.x).toBeLessThan(0)
    expect(decision.vector.y).toBeLessThan(0)
  })

  it('raid는 trait뿐 아니라 node energy와 cluster relation을 흔든다', () => {
    const world = createInitialWorld('raid-outcome')
    const source = world.clusters.find((cluster) => cluster.speciesId === 'rose-raid')!
    const target = world.clusters[0]
    const sector = world.sectors[0]
    const sourceNode = nodeInSector(world, source.id, source.color, sector, 'source')
    const targetNode = nodeInSector(world, target.id, target.color, sector, 'target')
    const next = resolveInteractions(
      { ...world, nodes: [sourceNode, { ...sourceNode, id: 'source-2' }, targetNode, { ...targetNode, id: 'target-2' }], clusters: [source, target], metrics: { ...world.metrics, resourcePressure: 100 } },
      () => 0,
    )

    expect(next.nodes.find((node) => node.id === sourceNode.id)?.energy).toBeGreaterThan(sourceNode.energy)
    expect(next.nodes.find((node) => node.id === targetNode.id)?.energy).toBeLessThan(targetNode.energy)
    expect(next.clusters.find((cluster) => cluster.id === source.id)?.relations[0]?.pressure).toBeGreaterThan(0)
  })

  it('absorption은 약한 target node 일부를 source cluster로 흡수할 수 있다', () => {
    const world = createInitialWorld('absorption-outcome')
    const source = world.clusters.find((cluster) => cluster.speciesId === 'khaki-adaptive')!
    const target = world.clusters[1]
    const sector = world.sectors[0]
    const targetNode = { ...nodeInSector(world, target.id, target.color, sector, 'target'), energy: 22 }
    const nodes = [
      nodeInSector(world, source.id, source.color, sector, 'source'),
      { ...nodeInSector(world, source.id, source.color, sector, 'source-2') },
      targetNode,
      { ...targetNode, id: 'target-2' },
    ]
    const next = resolveInteractions(
      { ...world, nodes, clusters: [source, target], metrics: { ...world.metrics, resourcePressure: 0 } },
      sequenceRng([0.99, 0.99, 0]),
    )

    expect(next.nodes.filter((node) => node.clusterId === source.id)).toHaveLength(3)
  })

  it('영토 구조물은 방어 중인 owner node를 회복시키고 spawn 준비를 돕는다', () => {
    const world = createInitialWorld('territory-structures')
    const cluster = world.clusters[0]
    const sector = world.sectors[0]
    const node = { ...nodeInSector(world, cluster.id, cluster.color, sector, 'guard'), energy: 50, lastSpawnTick: 100 }
    const territory = { ...territoryFor(cluster.id, sector.id), level: 4, influence: 80 }
    const next = updateTerritories({ ...world, nodes: [node], clusters: [cluster], territories: [territory] }, () => 0.99)

    expect(next.nodes[0].energy).toBeGreaterThan(node.energy)
    expect(next.nodes[0].lastSpawnTick).toBeLessThan(node.lastSpawnTick)
  })

  it('없는 trait이 오염되면 corrupted 흔적 trait으로 추가된다', () => {
    const world = createInitialWorld('contaminated-trait')
    const cluster = { ...world.clusters[0], traitStates: [] }
    const next = contaminateTrait(cluster, 'Fractured Lineage', 18)

    expect(next.traitStates[0]).toMatchObject({ label: 'Fractured Lineage', source: 'corrupted' })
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

function nodeInSector(
  world: ReturnType<typeof createInitialWorld>,
  clusterId: string,
  color: string,
  sector: ReturnType<typeof createInitialWorld>['sectors'][number],
  id: string,
) {
  return {
    ...world.nodes[0],
    id,
    clusterId,
    color,
    x: sector.x + sector.width * 0.5,
    y: sector.y + sector.height * 0.5,
    energy: 60,
  }
}

function sequenceRng(values: number[]) {
  let index = 0
  return () => values[Math.min(index++, values.length - 1)]
}
