import {
  Archive,
  Gauge,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from 'lucide-react'
import { useSimulationStore } from '../store/simulationStore'

export function ControlBar() {
  const isRunning = useSimulationStore((state) => state.isRunning)
  const start = useSimulationStore((state) => state.start)
  const pause = useSimulationStore((state) => state.pause)
  const resetWorkday = useSimulationStore((state) => state.resetWorkday)
  const setMode = useSimulationStore((state) => state.setMode)
  const applyAction = useSimulationStore((state) => state.applyAction)

  return (
    <div className="control-bar" aria-label="Simulation controls">
      <button type="button" onClick={isRunning ? pause : start}>
        {isRunning ? <Pause size={16} /> : <Play size={16} />}
        <span>{isRunning ? 'Pause' : 'Resume'}</span>
      </button>
      <button type="button" onClick={() => applyAction({ type: 'allocate-resource' })}>
        <Waves size={16} />
        <span>Allocate Resource</span>
      </button>
      <button type="button" onClick={() => applyAction({ type: 'reduce-noise' })}>
        <Gauge size={16} />
        <span>Reduce Noise</span>
      </button>
      <button type="button" onClick={() => applyAction({ type: 'archive-snapshot' })}>
        <Archive size={16} />
        <span>Archive Snapshot</span>
      </button>
      <button type="button" onClick={resetWorkday} title="Reset Workday">
        <RotateCcw size={16} />
        <span>Reset</span>
      </button>
      <button type="button" onClick={() => setMode('mini')} title="Mini Widget Mode">
        <Minimize2 size={16} />
        <span>Mini</span>
      </button>
    </div>
  )
}
