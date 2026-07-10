import { describe, expect, it } from 'vitest'
import { applyCreatureEvent, updateCreatureBehavior } from './creatureBehavior'
import { createInitialWorld } from './engine'
import { decideMovement, scoreResourceForNode } from './movement'
import type { Resource, SimulationNode } from './types'

const zeroRng = () => 0

describe('Creature behavior', () => {
  it('energy가 낮은 node는 hunger drive와 forager role을 얻는다', () => {
    const world = createInitialWorld('creature-hunger')
    const node = { ...world.nodes[0], energy: 18 }
    const next = updateCreatureBehavior({ ...world, nodes: [node], metrics: { ...world.metrics, resourcePressure: 74 } }, zeroRng)

    expect(next.creature.nodeStates[node.id].drive).toBe('hunger')
    expect(next.creature.nodeStates[node.id].role).toBe('forager')
  })

  it('food scent가 있는 sector의 resource 점수를 올린다', () => {
    const world = createInitialWorld('creature-food-scent')
    const sector = world.sectors[0]
    const node = { ...world.nodes[0], x: sector.x + 4, y: sector.y + 4, energy: 24 }
    const resource = resourceIn(sector.id, sector.x + 8, sector.y + 8)
    const plain = { ...world, nodes: [node], resources: [resource] }
    const scented = updateCreatureBehavior(plain, zeroRng)

    scented.creature.scentTrails.push({ id: 'food-test', kind: 'food', sectorId: sector.id, clusterId: node.clusterId, strength: 50, expiresAtTick: 999 })

    expect(scoreResourceForNode(node, resource, scented)).toBeGreaterThan(scoreResourceForNode(node, resource, plain))
  })

  it('fear drive는 target sector에서 멀어지는 movement를 만든다', () => {
    const world = createInitialWorld('creature-fear')
    const sector = world.sectors[0]
    const node = { ...world.nodes[0], x: sector.x + sector.width + 30, y: sector.y + 6, vx: 0, vy: 0 }
    const testWorld = {
      ...world,
      nodes: [node],
      resources: [],
      creature: {
        ...world.creature,
        nodeStates: {
          [node.id]: { nodeId: node.id, drive: 'fear' as const, driveIntensity: 1, role: 'scout' as const, targetSectorId: sector.id, lastUpdatedTick: 1 },
        },
      },
    }

    expect(decideMovement(node, testWorld, []).vector.x).toBeGreaterThan(0)
  })

  it('Lead Node 주변에 follower가 모이면 ritual site가 생긴다', () => {
    const world = createInitialWorld('creature-ritual')
    const lead = { ...world.nodes[0], id: 'lead-ritual', energy: 150, influenceRadius: 42 }
    const followers = Array.from({ length: 7 }, (_, index) => nearNode(world.nodes[index + 1], lead, index))
    const cluster = { ...world.clusters[0], leadNodeId: lead.id, population: 12, speciesMomentum: 80 }
    const next = updateCreatureBehavior({ ...world, nodes: [lead, ...followers], clusters: [cluster] }, zeroRng)

    expect(next.creature.ritualSites[0]?.clusterId).toBe(cluster.id)
  })

  it('internal feud는 faction member를 약화하고 Faction Scar를 남긴다', () => {
    const world = createInitialWorld('creature-feud')
    const faction = {
      id: 'faction-test',
      clusterId: world.clusters[0].id,
      leaderNodeId: world.nodes[0].id,
      doctrine: 'challenger-ring' as const,
      memberNodeIds: world.nodes.slice(0, 4).map((node) => node.id),
      pressure: 90,
      loyalty: 12,
      createdAtTick: 1,
    }
    const next = applyCreatureEvent({ ...world, creature: { ...world.creature, factions: [faction] } }, 'internal-feud', zeroRng)

    expect(next.nodes[0].energy).toBeLessThan(world.nodes[0].energy)
    expect(next.clusters[0].traitStates.some((trait) => trait.label === 'Faction Scar')).toBe(true)
  })
})

function resourceIn(id: string, x: number, y: number): Resource {
  return { id, x, y, amount: 18, type: 'dense', decayRate: 0, signalRadius: 90, nutrition: 24, volatilityRisk: 0, affinityTags: [] }
}

function nearNode(node: SimulationNode, lead: SimulationNode, index: number): SimulationNode {
  return { ...node, clusterId: lead.clusterId, x: lead.x + index + 1, y: lead.y + 2, energy: 80 }
}
