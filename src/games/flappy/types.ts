import { ASSETS } from './core/Paths'

export const SPARKY = {
  texture: 'bird-sparky',
  flyAnim: 'sparky-fly',
  asset: ASSETS + '/bird1.png',
} as const

// UBBW: one run, as the game reports it when the bird dies.
export type FlappyStats = {
  score: number
  hits: number
  hearts: number
  stars: number
  cause: 'pipe' | 'fall'
  log: DeveeLog
}

// UBBW (0111): the server picks each run's pipes and checks the flight. ms = game time since take-off, y = bird height.
export type DeveeLayout = { seed: string; pipes: [number, number][] }   // per pipe: [gap position 0–1000, gap size]
export type DeveeLog = {
  h: number                         // screen height the run was flown on
  f: [number, number][]             // flaps: [ms, y]
  // pipes passed: [ms, y, frame ms]. Phaser moves the sprite at the end of a frame, so y is the bird's height at ms
  // (the frame's start) while the pass itself happened somewhere in that frame
  p: [number, number, number][]
  x: number[]                       // hits: ms
  i: [number, 'h' | 's'][]          // pickups: [ms, heart | star]
}
