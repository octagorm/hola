// The painted backgrounds behind La palabra, El rosco, Letras, El reloj
// blando, ¿El o la?, Sopa de letras and Acento, El rosco's presenter,
// Acento's dancer and the train of Palabras encadenadas: their names,
// sizes and where in the picture what matters lies, shared by the pages
// and the prompts (data/fondos-prompts.ts).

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
// Sopa de letras' patio in Seville
export const PATIO = 'sopa/patio'
// Acento's fair at night
export const FERIA = 'acento/feria'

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

// Acento's dancer, a sheet of four figures: waiting, stamping her foot,
// at the end of the dance, and shrugging a miss off
export const CANDELA = 'acento/candela'
export const POSES = ['wait', 'stamp', 'glad', 'kind'] as const
export type Pose = (typeof POSES)[number]
export const DANCER = { w: 480, h: 800 } as const
export const candela = (pose: Pose) => `${CANDELA}-${pose}`

// Palabras encadenadas' train: the country it runs through, three wide
// strips from the mountains to the sea, each with the top of its railway
// embankment level across it at `rail` of its height, and the engine and
// the carriage, cut out, seen square from the side and heading right
export const PAISAJES = [
  'cadena/sierra',
  'cadena/llano',
  'cadena/costa',
] as const
export const PAISAJE = { w: 2000, h: 900, rail: 0.887 } as const
export const LOCOMOTORA = 'cadena/locomotora'
export const VAGON = 'cadena/vagon'
export const TREN = { w: 720, h: 400 } as const
