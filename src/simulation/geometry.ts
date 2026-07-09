import { WORLD_HEIGHT, WORLD_WIDTH } from './constants'

const EDGE_PADDING = 2
const WALL_BOUNCE = 0.42
const MIN_REBOUND_SPEED = 0.16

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

export function keepInsideWorldWithBounce(x: number, y: number, vx: number, vy: number) {
  const position = {
    x: clamp(x, EDGE_PADDING, WORLD_WIDTH - EDGE_PADDING),
    y: clamp(y, EDGE_PADDING, WORLD_HEIGHT - EDGE_PADDING),
  }
  return {
    ...position,
    vx: bounceAxis(x, vx, WORLD_WIDTH),
    vy: bounceAxis(y, vy, WORLD_HEIGHT),
  }
}

function bounceAxis(value: number, velocity: number, max: number) {
  if (value < EDGE_PADDING && velocity < 0) return rebound(velocity, 1)
  if (value > max - EDGE_PADDING && velocity > 0) return rebound(velocity, -1)
  return velocity
}

function rebound(velocity: number, direction: 1 | -1) {
  return direction * Math.max(MIN_REBOUND_SPEED, Math.abs(velocity) * WALL_BOUNCE)
}
