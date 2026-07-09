import { Maximize2, Pause, Play } from 'lucide-react'
import { PixelField } from './PixelField'
import { useSimulationStore } from '../store/simulationStore'

export function MiniWidget() {
  const isRunning = useSimulationStore((state) => state.isRunning)
  const metrics = useSimulationStore((state) => state.world.metrics)
  const climate = useSimulationStore((state) => state.world.chronicle.climate)
  const setMode = useSimulationStore((state) => state.setMode)
  const start = useSimulationStore((state) => state.start)
  const pause = useSimulationStore((state) => state.pause)

  return (
    <main className="mini-shell" aria-label="Office Eden mini widget">
      <header className="mini-header">
        <h1>Office Eden</h1>
        <div className="mini-actions">
          <button type="button" onClick={isRunning ? pause : start} title="Pause or resume">
            {isRunning ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button type="button" onClick={() => setMode('dashboard')} title="Dashboard Mode">
            <Maximize2 size={15} />
          </button>
        </div>
      </header>
      <dl className="mini-metrics">
        <div>
          <dt>Stability</dt>
          <dd>{Math.round(metrics.stability)}%</dd>
        </div>
        <div>
          <dt>Nodes</dt>
          <dd>{metrics.nodeCount}</dd>
        </div>
        <div>
          <dt>Clusters</dt>
          <dd>{metrics.clusterCount}</dd>
        </div>
      </dl>
      <PixelField variant="mini" />
      <p className="operation-line">{metrics.load} Operation / {climate.label}</p>
    </main>
  )
}
