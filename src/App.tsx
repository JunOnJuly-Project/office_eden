import { ActivityLog } from './components/ActivityLog'
import { ControlBar } from './components/ControlBar'
import { MetricsPanel } from './components/MetricsPanel'
import { MiniWidget } from './components/MiniWidget'
import { PixelField } from './components/PixelField'
import { WorldChronicle } from './components/WorldChronicle'
import { useSimulationLoop } from './hooks/useSimulationLoop'
import { useSimulationStore } from './store/simulationStore'

export function App() {
  useSimulationLoop()

  const mode = useSimulationStore((state) => state.mode)

  if (mode === 'mini') {
    return <MiniWidget />
  }

  return (
    <main className="app-shell" aria-label="Office Eden dashboard">
      <header className="top-bar">
        <div>
          <h1>Office Eden</h1>
          <p className="system-line">Background process remains operational.</p>
        </div>
        <ControlBar />
      </header>

      <section className="dashboard-grid">
        <PixelField variant="dashboard" />
        <MetricsPanel />
      </section>

      <WorldChronicle />
      <ActivityLog />
    </main>
  )
}
