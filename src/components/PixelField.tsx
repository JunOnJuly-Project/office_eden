import { useEffect, useRef, useState } from 'react'
import { SECTOR_COLUMNS, SECTOR_ROWS, WORLD_HEIGHT, WORLD_WIDTH } from '../simulation/constants'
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
  syncCanvasSize(canvas, size, ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  paintBackground(context, size)
  paintSectorGrid(context, size)
  paintTerritories(context, world, size)
  world.resources.forEach((resource) => paintResource(context, resource, size))
  const leadIds = new Set(world.clusters.map((cluster) => cluster.leadNodeId).filter(Boolean))
  paintNodes(context, world.nodes, leadIds, size)
}

function syncCanvasSize(canvas: HTMLCanvasElement, size: { width: number; height: number }, ratio: number) {
  const width = Math.floor(size.width * ratio)
  const height = Math.floor(size.height * ratio)
  if (canvas.width === width && canvas.height === height) return
  canvas.width = width
  canvas.height = height
  canvas.style.width = `${size.width}px`
  canvas.style.height = `${size.height}px`
}

function paintBackground(context: CanvasRenderingContext2D, size: { width: number; height: number }) {
  context.fillStyle = '#f8faf9'
  context.fillRect(0, 0, size.width, size.height)
}

function paintSectorGrid(context: CanvasRenderingContext2D, size: { width: number; height: number }) {
  context.strokeStyle = 'rgba(80, 95, 105, 0.055)'
  context.beginPath()
  for (let col = 0; col <= SECTOR_COLUMNS; col += 1) addVerticalGridLine(context, col, size)
  for (let row = 0; row <= SECTOR_ROWS; row += 1) addHorizontalGridLine(context, row, size)
  context.stroke()
}

function addVerticalGridLine(context: CanvasRenderingContext2D, col: number, size: { width: number; height: number }) {
  const x = (col / SECTOR_COLUMNS) * size.width
  context.moveTo(x, 0)
  context.lineTo(x, size.height)
}

function addHorizontalGridLine(context: CanvasRenderingContext2D, row: number, size: { width: number; height: number }) {
  const y = (row / SECTOR_ROWS) * size.height
  context.moveTo(0, y)
  context.lineTo(size.width, y)
}

function paintTerritories(context: CanvasRenderingContext2D, world: WorldState, size: { width: number; height: number }) {
  const sectors = new Map(world.sectors.map((sector) => [sector.id, sector]))
  const clusters = new Map(world.clusters.map((cluster) => [cluster.id, cluster]))
  ;(world.territories ?? []).forEach((territory) => paintTerritory(context, sectors, clusters, territory, size))
}

function paintTerritory(
  context: CanvasRenderingContext2D,
  sectors: Map<string, Sector>,
  clusters: Map<string, WorldState['clusters'][number]>,
  territory: WorldState['territories'][number],
  size: { width: number; height: number },
) {
  const sector = sectors.get(territory.sectorId)
  const cluster = clusters.get(territory.ownerClusterId)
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

function paintNodes(
  context: CanvasRenderingContext2D,
  nodes: SimulationNode[],
  leadIds: Set<string | undefined>,
  size: { width: number; height: number },
) {
  const leads: SimulationNode[] = []
  nodes.forEach((node) => {
    if (leadIds.has(node.id)) leads.push(node)
    else paintNode(context, node, size, false)
  })
  leads.forEach((node) => paintNode(context, node, size, true))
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
