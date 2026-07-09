import { useEffect, useRef, useState } from 'react'
import { WORLD_HEIGHT, WORLD_WIDTH } from '../simulation/constants'
import type { Resource, Sector, SimulationNode, WorldState } from '../simulation/types'
import { useSimulationStore } from '../store/simulationStore'

type PixelFieldProps = {
  variant: 'dashboard' | 'mini'
}

export function PixelField({ variant }: PixelFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState({ width: WORLD_WIDTH, height: WORLD_HEIGHT })
  const world = useSimulationStore((state) => state.world)

  useEffect(() => observeContainer(containerRef.current, setSize), [])
  useEffect(() => drawWorld(canvasRef.current, world, size), [world, size])

  return (
    <div className={`pixel-field ${variant}`} ref={containerRef}>
      <canvas
        ref={canvasRef}
        width={size.width}
        height={size.height}
        aria-label="Pixel Field"
      />
    </div>
  )
}

function observeContainer(
  node: HTMLDivElement | null,
  setSize: (size: { width: number; height: number }) => void,
) {
  if (!node) return

  const update = () => {
    const rect = node.getBoundingClientRect()
    setSize({ width: Math.max(220, rect.width), height: Math.max(160, rect.height) })
  }
  const observer = new ResizeObserver(update)
  observer.observe(node)
  update()
  return () => observer.disconnect()
}

function drawWorld(canvas: HTMLCanvasElement | null, world: WorldState, size: { width: number; height: number }) {
  const context = canvas?.getContext('2d')
  if (!canvas || !context) return

  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.floor(size.width * ratio)
  canvas.height = Math.floor(size.height * ratio)
  canvas.style.width = `${size.width}px`
  canvas.style.height = `${size.height}px`
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  paintBackground(context, size)
  world.sectors.forEach((sector) => paintSector(context, sector, size))
  ;(world.territories ?? []).forEach((territory) => paintTerritory(context, world, territory, size))
  world.resources.forEach((resource) => paintResource(context, resource, size))
  const leadIds = new Set(world.clusters.map((cluster) => cluster.leadNodeId).filter(Boolean))
  world.nodes.filter((node) => !leadIds.has(node.id)).forEach((node) => paintNode(context, node, size, false))
  world.nodes.filter((node) => leadIds.has(node.id)).forEach((node) => paintNode(context, node, size, true))
}

function paintBackground(context: CanvasRenderingContext2D, size: { width: number; height: number }) {
  context.fillStyle = '#f8faf9'
  context.fillRect(0, 0, size.width, size.height)
}

function paintSector(context: CanvasRenderingContext2D, sector: Sector, size: { width: number; height: number }) {
  const x = scaleX(sector.x, size.width)
  const y = scaleY(sector.y, size.height)
  context.strokeStyle = 'rgba(80, 95, 105, 0.055)'
  context.strokeRect(x, y, scaleX(sector.width, size.width), scaleY(sector.height, size.height))
}

function paintTerritory(
  context: CanvasRenderingContext2D,
  world: WorldState,
  territory: WorldState['territories'][number],
  size: { width: number; height: number },
) {
  const sector = world.sectors.find((item) => item.id === territory.sectorId)
  const cluster = world.clusters.find((item) => item.id === territory.ownerClusterId)
  if (!sector || !cluster) return
  context.fillStyle = withAlpha(cluster.color, 0.08 + territory.level * 0.015)
  context.fillRect(scaleX(sector.x, size.width), scaleY(sector.y, size.height), scaleX(sector.width, size.width), scaleY(sector.height, size.height))
}

function paintResource(context: CanvasRenderingContext2D, resource: Resource, size: { width: number; height: number }) {
  context.fillStyle = colorForResource(resource)
  const sizePx = resource.type === 'dense' ? 2.2 : resource.type === 'rare' ? 2 : 1.5
  context.fillRect(scaleX(resource.x, size.width), scaleY(resource.y, size.height), sizePx, sizePx)
}

function paintNode(context: CanvasRenderingContext2D, node: SimulationNode, size: { width: number; height: number }, isLead: boolean) {
  const alpha = node.state === 'decay' ? 0.25 : 0.78
  context.fillStyle = withAlpha(node.color, alpha)
  const pixelSize = nodeSize(node, isLead)
  context.fillRect(scaleX(node.x, size.width), scaleY(node.y, size.height), pixelSize, pixelSize)
}

function scaleX(value: number, width: number) {
  return (value / WORLD_WIDTH) * width
}

function scaleY(value: number, height: number) {
  return (value / WORLD_HEIGHT) * height
}

function nodeSize(node: SimulationNode, isLead: boolean) {
  if (isLead) return node.isVariant ? 6 : 5
  return node.energy > 70 ? 3 : 2
}

function withAlpha(color: string, alpha: number) {
  const red = Number.parseInt(color.slice(1, 3), 16)
  const green = Number.parseInt(color.slice(3, 5), 16)
  const blue = Number.parseInt(color.slice(5, 7), 16)
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

function colorForResource(resource: Resource) {
  if (resource.type === 'rare') return 'rgba(165, 123, 36, 0.58)'
  if (resource.type === 'unstable') return 'rgba(150, 104, 82, 0.48)'
  if (resource.type === 'dense') return 'rgba(78, 118, 96, 0.42)'
  return 'rgba(90, 125, 106, 0.26)'
}
