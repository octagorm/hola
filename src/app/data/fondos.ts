// The painted backgrounds behind La palabra, El rosco, Letras, El reloj
// blando and ¿El o la?, and El rosco's presenter: their names, sizes and
// where in the picture what matters lies, shared by the pages and the
// prompts (data/fondos-prompts.ts).

// A background is painted twice, tall for a phone and wide for a computer
// (the wide one ends in -ancho), and fills the screen behind the game
export const TALL = { w: 900, h: 1350 } as const
export const WIDE = { w: 1800, h: 1200 } as const
export const wide = (name: string) => `${name}-ancho`

// La palabra's fishing village by the sea, dark, and lit for its fiesta
export const NOCHE = 'palabra/noche'
export const FIESTA = 'palabra/fiesta'
// El rosco's studio
export const PLATO = 'rosco/plato'
// Letras' print shop
export const IMPRENTA = 'letras/imprenta'
// ¿El o la?'s tavern
export const TABERNA = 'elola/taberna'

// El reloj blando's desert by day and at dusk, without the block, the
// watch or the sun, which the page draws over it: shown from the drawing's
// (x, y), w × h of its units, with the horizon where the page has it
export const DIA = 'reloj/dia'
export const OCASO = 'reloj/ocaso'
export const DESERT = { x: 0, y: 20, w: 600, h: 800, horizon: 0.5 } as const

// El rosco's presenter, a sheet of four busts, cut into one for each face
export const MARISOL = 'rosco/marisol'
export const FACES = ['wait', 'talk', 'glad', 'kind'] as const
export type Face = (typeof FACES)[number]
export const BUST = { w: 480, h: 520 } as const
export const marisol = (face: Face) => `${MARISOL}-${face}`
