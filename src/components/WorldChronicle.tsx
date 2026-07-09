import { useSimulationStore } from '../store/simulationStore'

export function WorldChronicle() {
  const world = useSimulationStore((state) => state.world)
  const { chronicle } = world
  const colorByCluster = new Map(world.clusters.map((cluster) => [cluster.id, cluster.color]))

  return (
    <section className="chronicle-band" aria-label="World Chronicle">
      <div className="section-heading">
        <h2>World Chronicle</h2>
        <span>{chronicle.mood}</span>
      </div>
      <div className="chronicle-grid">
        <ClimateBlock />
        <div className="memory-column" aria-label="Species Memory">
          {chronicle.speciesMemories.slice(0, 8).map((memory) => (
            <div className="memory-row" key={memory.clusterId}>
              <span className="swatch" style={{ background: colorByCluster.get(memory.clusterId) }} />
              <strong>{memory.code}</strong>
              <span>{memory.title}</span>
              <em>{memory.motif}</em>
            </div>
          ))}
        </div>
        <div className="chronicle-column" aria-label="Chronicle Timeline">
          {chronicle.leaderSpotlights.slice(0, 2).map((spotlight) => (
            <div className="spotlight-row" key={`${spotlight.clusterId}-${spotlight.nodeId}`}>
              <strong>{spotlight.title}</strong>
              <span>{spotlight.nodeId}</span>
              <em>{spotlight.reason}</em>
            </div>
          ))}
          {chronicle.entries.slice(0, 4).map((entry) => (
            <div className={`chronicle-entry tone-${entry.tone}`} key={entry.id}>
              <strong>{entry.title}</strong>
              <span>{entry.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ClimateBlock() {
  const climate = useSimulationStore((state) => state.world.chronicle.climate)
  const phase = `${Math.round(climate.phase * 100)}%`
  return (
    <div className="climate-block" aria-label="World Climate">
      <span>Climate</span>
      <strong>{climate.label}</strong>
      <div className="climate-meter" aria-label={`Season phase ${phase}`}>
        <span style={{ width: phase }} />
      </div>
      <small>Resource {Math.round(climate.resourceMultiplier * 100)}%</small>
      <small>Mutation {Math.round(climate.mutationPressure * 100000) / 100}%</small>
    </div>
  )
}
