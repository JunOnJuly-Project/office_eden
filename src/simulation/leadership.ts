import { chance, type Rng } from './rng'
import { awardTraitXp } from './traits'
import type { SimulationNode, WorldState } from './types'

export function updateLeadership(world: WorldState, rng: Rng): WorldState {
  let logs = world.logs
  const clusters = world.clusters.map((cluster) => {
    const nodes = world.nodes.filter((node) => node.clusterId === cluster.id)
    const currentLead = nodes.find((node) => node.id === cluster.leadNodeId)
    const lead = currentLead ?? selectLeadNode(nodes)
    if (!lead) return { ...cluster, leadNodeId: undefined, leadProfile: undefined }

    const changed = Boolean(cluster.leadNodeId) && cluster.leadNodeId !== lead.id
    const reason = lead.isVariant ? 'variant dominance' : 'longest active signal'
    const since = currentLead ? cluster.leadProfile?.since ?? Date.now() : Date.now()
    const leadProfile = { nodeId: lead.id, score: leadScore(lead), since, reason }
    let next = awardTraitXp({ ...cluster, leadNodeId: lead.id, leadProfile }, lead.isVariant ? 'Variant Drift' : 'Crisis Memory', lead.isVariant ? 8 : 3, 'learned')

    if (changed && chance(rng, 0.45)) {
      logs = [systemEvent('lead-succession', `Lead Node succession recorded in Cluster ${cluster.code}.`), ...logs]
    }
    return next
  })

  return { ...world, clusters, logs }
}

export function leadScore(node: SimulationNode) {
  const lineage = node.generation * 16 + node.childIds.length * 18
  const variantBonus = node.isVariant ? 90 : 0
  return Math.round(node.age * 0.012 + node.energy * 1.5 + lineage + node.leadership * 80 + variantBonus)
}

function selectLeadNode(nodes: SimulationNode[]) {
  return [...nodes].sort((a, b) => leadScore(b) - leadScore(a))[0]
}

function systemEvent(type: 'lead-succession', message: string) {
  const at = Date.now()
  return { id: `L-${at}-${type}`, at, type, message }
}
