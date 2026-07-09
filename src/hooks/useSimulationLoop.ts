import { useEffect } from 'react'
import { FRAME_INTERVAL_MS, MAX_FRAME_DELTA_MS } from '../simulation/constants'
import { useSimulationStore } from '../store/simulationStore'

export function useSimulationLoop() {
  const isRunning = useSimulationStore((state) => state.isRunning)
  const tick = useSimulationStore((state) => state.tick)

  useEffect(() => {
    let frameId = 0
    let lastFrameAt = performance.now()

    const step = (now: number) => {
      const delta = Math.min(now - lastFrameAt, MAX_FRAME_DELTA_MS)
      if (isRunning && !document.hidden && delta >= FRAME_INTERVAL_MS) {
        tick(delta)
        lastFrameAt = now
      }
      frameId = requestAnimationFrame(step)
    }

    frameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameId)
  }, [isRunning, tick])
}
