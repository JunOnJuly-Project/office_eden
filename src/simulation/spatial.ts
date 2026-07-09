import { SECTOR_COLUMNS, SECTOR_ROWS, WORLD_HEIGHT, WORLD_WIDTH } from './constants'
import type { Resource, Sector, SimulationNode, WorldState } from './types'

export function sectorForPoint(world: WorldState, x: number, y: number): Sector | undefined {
  const { col, row } = sectorCoordinate(x, y)
  return world.sectors[row * SECTOR_COLUMNS + col]
}

export function indexNodesBySector(world: WorldState, nodes = world.nodes) {
  const index = emptySectorIndex<SimulationNode>(world)
  nodes.forEach((node) => pushIntoSector(index, world, node, node.x, node.y))
  return index
}

export function indexResourcesBySector(world: WorldState, resources = world.resources) {
  const index = emptySectorIndex<Resource>(world)
  resources.forEach((resource) => pushIntoSector(index, world, resource, resource.x, resource.y))
  return index
}

export function nearbySectors(world: WorldState, x: number, y: number, radius: number): Sector[] {
  const min = sectorCoordinate(x - radius, y - radius)
  const max = sectorCoordinate(x + radius, y + radius)
  const sectors: Sector[] = []

  for (let row = min.row; row <= max.row; row += 1) {
    for (let col = min.col; col <= max.col; col += 1) {
      const sector = world.sectors[row * SECTOR_COLUMNS + col]
      if (sector) sectors.push(sector)
    }
  }
  return sectors
}

export function sectorCenter(sector: Sector) {
  return { x: sector.x + sector.width * 0.5, y: sector.y + sector.height * 0.5 }
}

function emptySectorIndex<T>(world: WorldState) {
  return new Map(world.sectors.map((sector) => [sector.id, [] as T[]]))
}

function pushIntoSector<T>(index: Map<string, T[]>, world: WorldState, item: T, x: number, y: number) {
  const sector = sectorForPoint(world, x, y)
  if (!sector) return
  index.get(sector.id)?.push(item)
}

function sectorCoordinate(x: number, y: number) {
  const col = clampIndex(Math.floor((x / WORLD_WIDTH) * SECTOR_COLUMNS), SECTOR_COLUMNS)
  const row = clampIndex(Math.floor((y / WORLD_HEIGHT) * SECTOR_ROWS), SECTOR_ROWS)
  return { col, row }
}

function clampIndex(value: number, size: number) {
  return Math.max(0, Math.min(size - 1, value))
}
