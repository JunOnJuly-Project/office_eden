import type { Metrics } from '../simulation/types'
import { dominantTraits } from '../simulation/traits'
import { useSimulationStore } from '../store/simulationStore'

const metricLabels = [
  ['nodeCount', 'Nodes'],
  ['clusterCount', 'Clusters'],
  ['resourceTotal', 'Resource'],
  ['stability', 'Stability'],
  ['resourcePressure', 'Resource Pressure'],
] as const

export function MetricsPanel() {
  const metrics = useSimulationStore((state) => state.world.metrics)
  const records = useSimulationStore((state) => state.world.records)
  const clusters = useSimulationStore((state) => state.world.clusters)
  const chronicle = useSimulationStore((state) => state.world.chronicle)

  return (
    <aside className="metrics-panel" aria-label="System metrics">
      <div className="section-heading">
        <h2>System Status</h2>
        <span>{metrics.load}</span>
      </div>
      <dl className="metric-list">
        {metricLabels.map(([key, label]) => (
          <MetricRow key={key} label={label} value={formatMetric(key, metrics[key])} />
        ))}
      </dl>
      <div className="record-strip">
        <Record label="Climate" value={chronicle.climate.label} />
        <Record label="World Mood" value={chronicle.mood} />
        <Record label="Longest Active Node" value={records.longestActiveNode?.nodeId ?? '-'} />
        <Record label="Quiet Champion" value={records.quietChampion?.clusterCode ?? '-'} />
        <Record label="Most Resilient" value={records.mostResilientCluster?.clusterCode ?? '-'} />
      </div>
      <div className="cluster-signals" aria-label="Cluster Signals">
        <div className="section-heading">
          <h2>Cluster Signals</h2>
          <span>Lead / Trait / Claim</span>
        </div>
        {clusters.map((cluster) => (
          <div className="signal-row" key={cluster.id}>
            <span className="swatch" style={{ background: cluster.color }} />
            <span>{cluster.code}</span>
            <strong>{dominantTraits(cluster, 1)[0]?.label ?? cluster.behaviorTags?.[0]}</strong>
            <em>{cluster.leadNodeId ?? '-'}</em>
            <small>{(cluster.territoryIds ?? []).length > 0 ? `T${cluster.territoryIds.length}` : 'open'}</small>
            <small>{(cluster.variantLineages ?? []).length > 0 ? 'variant' : 'base'}</small>
          </div>
        ))}
      </div>
    </aside>
  )
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Record({ label, value }: { label: string; value: string }) {
  return (
    <div className="record-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function formatMetric(key: keyof Metrics, value: number | string) {
  if (key === 'stability' || key === 'resourcePressure') {
    return `${Math.round(Number(value))}%`
  }

  return String(value)
}
