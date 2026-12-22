import { POSTER, POSTER_REF } from './museo-prompts.ts'
import {
  BUST,
  DESERT,
  DIA,
  FACES,
  FIESTA,
  IMPRENTA,
  MARISOL,
  NOCHE,
  OCASO,
  PLATO,
  TABERNA,
  TALL,
  WIDE,
  wide,
} from './fondos.ts'

// The prompts for the backgrounds of data/fondos.ts, read only by
// scripts/pictures.mjs. A game is played over the middle of each, so what
// there is to see lies at the edges and the foot, around a calm middle.

const NONE =
  'No lettering, letters, words or numbers anywhere in the picture, no signature, no frame and no border.'
const TALL_FORMAT = 'Portrait format, 2:3.'
const WIDE_FORMAT = 'Landscape format, 3:2.'
const full = (name: string) => `.cache/pictures/${name}.png`

export interface FondoPrompt {
  shape: 'landscape' | 'portrait'
  size: string
  ref: string | Array<string>
  prompt: string
  cutout?: boolean
  parts?: ReadonlyArray<string>
}

// --- La palabra: the village before and at its fiesta ---

const VILLAGE =
  'A small Spanish fishing village by the sea at night, seen across its harbour: whitewashed cube houses with tiled roofs stepping up a hillside to a small white church with a bell tower, a quay with a row of low arches, two small fishing boats drawn up on the beach and one lying at anchor, dark headlands behind.'
const VILLAGE_TALL =
  'The upper half of the picture is a calm, empty night sky, without a moon. The whole village lies in a band across the picture between about 55% and 76% of the height, the church tower alone reaching up to about 50%. Below it, down to the bottom edge, is calm dark water, plain and quiet.'
const VILLAGE_WIDE =
  'The village climbs the hillside in the left third of the picture, from the bottom up to the church tower at about 30% of the height; in the right third a dark headland with a small lighthouse, and the boat at anchor before it. The middle third, from top to bottom, is only calm night sky over calm dark water, with a low far horizon at about 70% of the height, plain and empty.'
const ASLEEP =
  'Everybody is asleep: every window is dark, no lamps, no lights anywhere, and nobody about. Only deep slate blues and dusky blue-greens, the white walls a pale blue-grey in the starlight, so that the houses are plainly seen against the dark hill.'
const LIT =
  'The second reference image is this same village asleep: paint exactly the same picture, with every house, the church, the arches, the boats, the hills and the horizon in the same places and at the same sizes, changing only the light. Now it is the night of the village’s summer fiesta: warm yellow light in every window and in the arches of the quay, the church tower lit from below, strings of small round paper lanterns in coral, mustard and cream hung along the quay and from house to house and in the boats’ rigging, their light warm on the white walls, and warm reflections as flat broken bands in the water below. The sky stays the same calm deep blue. No fireworks and no people. The first reference image is for the poster’s style only.'

const village = (wideOne: boolean, lit: boolean) =>
  [
    VILLAGE,
    wideOne ? VILLAGE_WIDE : VILLAGE_TALL,
    lit ? LIT : ASLEEP,
    POSTER,
    NONE,
    wideOne ? WIDE_FORMAT : TALL_FORMAT,
  ].join(' ')

// --- El rosco: the studio, and Marisol ---

const STUDIO =
  'The empty set of a cheerful Spanish television quiz of the early 1960s, seen straight from the front: a warm mustard-yellow back wall with a big, quiet sunburst of broad rays in two close tones of mustard spreading from the middle, heavy curtains in terracotta drawn aside at the left and right edges, a row of simple round studio lamps on a dark bar along the top edge, and at the foot a low rounded stage in cream and sea green on a deep blue floor. Nobody there, no furniture, no camera.'
const STUDIO_CALM =
  'The whole middle of the picture is only the wall and its quiet rays, since a game is laid over it.'

const HOST =
  'Marisol, the warm, quick-witted presenter of a Spanish television quiz of the early 1960s, a woman of about forty-five with light olive skin, dark-brown hair in a rounded, lifted bob with a wave over the forehead, round coral earrings, and a sea-green dress with a wide cream collar; a made-up person, not any real presenter'
const FACE_WORDS = [
  'waiting for an answer, a friendly, curious look with one eyebrow lifted a little and the mouth closed',
  'speaking, mouth open in the middle of a word',
  'delighted, a broad open smile with the eyes narrowed, the chin lifted',
  'sorry on the player’s behalf, a small kind smile with the eyebrows drawn up in the middle, the head tilted to one side',
]
const SHEET_STYLE =
  'A Spanish travel poster of the 1920s–30s, in the style of the reference image, for its style only and not its subject: a lithograph in a handful of flat colours with no outlines and no shading, large simple shapes, light shown only by flat bands of colour, a sophisticated muted palette (sea green, sand, terracotta, slate blue, cream), slight paper grain. Not photographic, not 3D, never glossy, no painterly brushwork.'
const host = `A character sheet for a game: four pictures of the same person side by side in one row, evenly spaced with clear empty space between them, each the same size: ${HOST}. Each is a bust from the middle of the chest up, facing the viewer, cut off straight across the chest, hands out of sight. From left to right: first ${FACE_WORDS[0]}; second ${FACE_WORDS[1]}; third ${FACE_WORDS[2]}; fourth ${FACE_WORDS[3]}. The same person, clothes, colours, size and pose in all four; only the face changes, with a slight tilt of the head. A cut-out for a game, on a fully transparent background: no ground, no floor, no shadow, nothing behind it. ${SHEET_STYLE} ${NONE}`

// --- Letras: the print shop ---

const SHOP =
  'An old Spanish letterpress print shop at evening, seen straight from the front, in slate blue and deep blue with cream, terracotta and mustard: a plain slate-blue wall, and before it, along the foot of the picture, a long wooden workbench with a cast-iron hand press, an ink slab with a roller and a flat patch of terracotta ink, a tin of ink, a stack of cream paper and a sloping case of small compartments. High up, a cord with a few blank cream and terracotta sheets hung to dry on wooden pegs. Every sheet is blank. Nobody there.'
const SHOP_TALL =
  'The cord and its sheets lie in the top tenth of the picture; the bench and everything on it lie in the lowest third. Between them is only the plain, calm blue wall.'
const SHOP_WIDE =
  'The hand press stands large at the left edge and the sloping case and paper at the right edge; the middle half of the picture is only the plain, calm blue wall above a bare stretch of bench. The cord and its sheets are at the far left and far right of the top.'

// --- ¿El o la?: the tavern ---

const TAVERN =
  'An old Spanish tavern on a quiet night, seen straight from the front by someone sitting at a table: behind, a warm ochre plastered wall with a dado of blue-and-cream geometric tiles, a shelf with a few dark bottles and clay jugs, and a small deep window with the blue night outside; in front, filling the foot of the picture from edge to edge, the bare top of a wooden table in warm brown and terracotta planks. Nobody there, no candle, no lamp, no cards. Friendly and warm.'
const TAVERN_TALL =
  'The table’s far edge runs level across the picture at about 62% of the height, and the table is quite empty. The shelf and the window lie in the top fifth, and the wall below them is plain and calm.'
const TAVERN_WIDE =
  'The table’s far edge runs level across the picture at about 66% of the height. The shelf is at the left edge and the window at the right edge; on the table, at the far left, a clay wine jug and a small glass, and at the far right a dish of green olives. The middle half is only the plain wall above and the bare table below.'

// --- El reloj blando: the desert ---

const SANDS = [
  'A wide, empty, dreamlike desert plain under a big sky, as a stage waiting for something to be set upon it.',
  `The horizon is dead level, at exactly ${DESERT.horizon * 100}% of the picture’s height. Far off along it, low flat-topped mesas and one tall thin rock, all small, at the left and right edges only. On the plain a few long, soft-edged bands of sand in close tones, two or three small smooth stones near the edges, and at the far left, small and distant, one bare thin tree. The middle of the plain, from the horizon to the bottom edge, is bare, flat sand.`,
  'No sun, no moon and no stars in the sky, and nothing casts a long shadow, since they are laid over the picture later. No clock, no watch, no block, no table, no people, no animals. An original picture, and not after Salvador Dalí or any other painter.',
].join(' ')
const DAYLIGHT =
  'A bright, still morning: the sky pale sea green at the top, fading in a few flat bands to cream at the horizon, with one long thin cream cloud high on the right; the sand pale ochre and straw, the mesas dusty lilac.'
const SUNDOWN = `The second reference image is this same desert in the morning: paint exactly the same picture, with the horizon, the mesas, the tree, the stones, the cloud and the bands of sand in the same places and at the same sizes, changing only the colours. Now it is dusk, just after sunset: the sky deep violet-blue at the top, fading in a few flat bands through dusky rose to burning orange at the horizon, the cloud coral; the sand russet and plum, the mesas dark violet. The first reference image is for the poster’s style only.`

const both = (
  name: string,
  tall: string,
  wideOne: string,
  follows?: string,
): Record<string, FondoPrompt> => ({
  [name]: {
    shape: 'portrait',
    size: `${TALL.w}x${TALL.h}`,
    ref: follows ? [POSTER_REF, full(follows)] : POSTER_REF,
    prompt: tall,
  },
  [wide(name)]: {
    shape: 'landscape',
    size: `${WIDE.w}x${WIDE.h}`,
    ref: follows ? [POSTER_REF, full(wide(follows))] : POSTER_REF,
    prompt: wideOne,
  },
})
const scene = (tall: boolean, ...parts: Array<string>) =>
  [...parts, POSTER, NONE, tall ? TALL_FORMAT : WIDE_FORMAT].join(' ')
const desert = (light: string) =>
  [SANDS, light, POSTER, NONE, TALL_FORMAT].join(' ')

// Every picture by its name, for scripts/pictures.mjs
export const FONDO_PICTURES: Record<string, FondoPrompt> = {
  ...both(NOCHE, village(false, false), village(true, false)),
  ...both(FIESTA, village(false, true), village(true, true), NOCHE),
  ...both(
    PLATO,
    scene(true, STUDIO, STUDIO_CALM),
    scene(false, STUDIO, STUDIO_CALM),
  ),
  [MARISOL]: {
    shape: 'landscape',
    size: `${BUST.w}x${BUST.h}`,
    ref: POSTER_REF,
    cutout: true,
    parts: FACES,
    prompt: host,
  },
  ...both(
    IMPRENTA,
    scene(true, SHOP, SHOP_TALL),
    scene(false, SHOP, SHOP_WIDE),
  ),
  ...both(
    TABERNA,
    scene(true, TAVERN, TAVERN_TALL),
    scene(false, TAVERN, TAVERN_WIDE),
  ),
  [DIA]: {
    shape: 'portrait',
    size: `${DESERT.w * 2}x${DESERT.h * 2}`,
    ref: POSTER_REF,
    prompt: desert(DAYLIGHT),
  },
  [OCASO]: {
    shape: 'portrait',
    size: `${DESERT.w * 2}x${DESERT.h * 2}`,
    ref: [POSTER_REF, full(DIA)],
    prompt: desert(SUNDOWN),
  },
}
