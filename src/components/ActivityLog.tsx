import { useSimulationStore } from '../store/simulationStore'

export function ActivityLog() {
  const logs = useSimulationStore((state) => state.world.logs)

  return (
    <section className="activity-band" aria-label="Activity Log">
      <div className="section-heading">
        <h2>Activity Log</h2>
        <span>{logs.length} retained</span>
      </div>
      <ol className="log-list">
        {logs.map((log, index) => (
          <li key={`${log.id}-${index}`}>
            <time>{formatTime(log.at)}</time>
            <span>{log.message}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function formatTime(ms: number) {
  const date = new Date(ms)
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
