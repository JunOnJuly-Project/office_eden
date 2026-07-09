import { describe, expect, it } from 'vitest'
import { applyDirectorEvent } from './director'
import { createInitialWorld } from './engine'
import { decideMovement } from './movement'
import { createSeededRng } from './rng'
import { sectorCenter } from './spatial'
import { updateTerritories } from './territory'
import type { Cluster, Sector, Territory } from './types'

describe('Territory expansion campaign', () => {
  it('expansion event는 대상 sector와 cluster를 ecology state에 기록한다', () => {
    const world = createInitialWorld('expansion-event')
    const sector = world.sectors[1]
    const attacker = world.clusters[4]
    const defender = world.clusters[1]
    const territory = territoryFor(defender.id, sector.id)
    const next = applyDirectorEvent(
      { ...world, tickCount: 420, territories: [territory] },
      { type: 'territory-expansion', clusterId: attacker.id, sector, message: 'test expansion' },
      createSeededRng('expansion-event'),
    )

    expect(next.ecology.expansionClusterId).toBe(attacker.id)
    expect(next.ecology.expansionSectorId).toBe(sector.id)
    expect(next.territories[0].claimPressure[attacker.id]).toBeGreaterThanOrEqual(34)
  })

  it('expansion 중인 Lead Node는 대상 frontier sector 쪽으로 이동한다', () => {
    const world = createInitialWorld('expansion-movement')
    const sector = world.sectors[0]
    const target = world.sectors[1]
    const cluster = withLead(world.clusters[4], 'expansion-lead')
    const center = sectorCenter(sector)
    const node = { ...world.nodes[0], id: 'expansion-lead', clusterId: cluster.id, color: cluster.color, x: center.x, y: center.y, vx: 0, vy: 0 }
    const testWorld = {
      ...world,
      clusters: [cluster],
      nodes: [node],
      resources: [],
      territories: [territoryFor(cluster.id, sector.id)],
      ecology: { ...world.ecology, expansionClusterId: cluster.id, expansionSectorId: target.id, expansionUntilTick: 900 },
    }

    expect(decideMovement(node, testWorld, []).vector.x).toBeGreaterThan(0.2)
  })

  it('active expansion front는 대상 영토에 지속 claim pressure를 남긴다', () => {
    const world = createInitialWorld('expansion-pressure')
    const target = world.sectors[1]
    const attacker = { ...world.clusters[4], population: 42 }
    const defender = world.clusters[1]
    const territory = territoryFor(defender.id, target.id)
    const testWorld = {
      ...world,
      tickCount: 500,
      clusters: [attacker, defender],
      nodes: [],
      territories: [territory],
      ecology: { ...world.ecology, expansionClusterId: attacker.id, expansionSectorId: target.id, expansionUntilTick: 900 },
    }
    const next = updateTerritories(testWorld, createSeededRng('expansion-pressure'))

    expect(next.territories[0].contestedBy).toContain(attacker.id)
    expect(next.territories[0].claimPressure[attacker.id]).toBeGreaterThan(0)
  })
})

function withLead(cluster: Cluster, leadNodeId: string): Cluster {
  return { ...cluster, leadNodeId, leadProfile: { nodeId: leadNodeId, score: 100, since: 1, reason: 'test' } }
}

function territoryFor(ownerClusterId: string, sectorId: Sector['id']): Territory {
  return {
    id: `T-${ownerClusterId}-${sectorId}`,
    ownerClusterId,
    sectorId,
    influence: 64,
    level: 1,
    stability: 66,
    prosperity: 42,
    resourceBias: ['dense'],
    defense: 32,
    contestedBy: [],
    structures: ['Signal Anchor'],
    claimPressure: {},
    occupationStyle: 'settlement',
  }
}
