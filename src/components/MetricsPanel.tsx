import type { Metrics } from '../simulation/types'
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
        <Record label="Longest Active Node" value={records.longestActiveNode?.nodeId ?? '-'} />
        <Record label="Quiet Champion" value={records.quietChampion?.clusterCode ?? '-'} />
        <Record label="Most Resilient" value={records.mostResilientCluster?.clusterCode ?? '-'} />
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
