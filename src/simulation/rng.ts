export type Rng = () => number

export function createSeededRng(seed: string): Rng {
  let state = hashSeed(seed)
  return () => {
    state += 0x6d2b79f5
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function nextRange(rng: Rng, min: number, max: number) {
  return min + (max - min) * rng()
}

export function nextInt(rng: Rng, min: number, max: number) {
  return Math.floor(nextRange(rng, min, max + 1))
}

export function chance(rng: Rng, probability: number) {
  return rng() < probability
}

export function pick<T>(items: T[], rng: Rng) {
  return items[Math.floor(rng() * items.length)]
}

function hashSeed(seed: string) {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}
