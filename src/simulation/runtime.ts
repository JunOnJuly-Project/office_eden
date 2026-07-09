import type { SimulationMode } from './types'

export function detectRuntime() {
  return typeof window !== 'undefined' && '__TAURI__' in window ? 'tauri' : 'web'
}

export function defaultModeForRuntime(): SimulationMode {
  return detectRuntime() === 'tauri' ? 'mini' : 'dashboard'
}
