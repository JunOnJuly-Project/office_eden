import { WORLD_HEIGHT, WORLD_WIDTH } from './constants'

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function distanceSquared(ax: number, ay: number, bx: number, by: number) {
  const dx = ax - bx
  const dy = ay - by
  return dx * dx + dy * dy
}

export function normalize(dx: number, dy: number) {
  const length = Math.hypot(dx, dy) || 1
  return { x: dx / length, y: dy / length }
}

export function keepInsideWorld(x: number, y: number) {
  return {
    x: clamp(x, 0, WORLD_WIDTH),
    y: clamp(y, 0, WORLD_HEIGHT),
  }
}
