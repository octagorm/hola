import type { Pic } from './orden.ts'

// Orden's painted vignettes, shared by the page (games/vinetas.tsx) and
// the prompts (data/orden-prompts.ts): their names, and the panel's shape
// at twice its largest size on the page
export const PANEL = { w: 1200, h: 700 } as const
export const vineta = (pic: Pic) => `orden/${pic}`
