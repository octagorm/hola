import { POSTER, POSTER_REF } from './museo-prompts.ts'
import {
  BUST,
  CANDELA,
  DANCER,
  DESERT,
  DIA,
  FACES,
  FERIA,
  FIESTA,
  IMPRENTA,
  LOCOMOTORA,
  MARISOL,
  NOCHE,
  OCASO,
  PAISAJE,
  PAISAJES,
  PATIO,
  PLATO,
  POSES,
  TABERNA,
  TALL,
  TREN,
  VAGON,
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
  level?: string
  gravity?: string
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

// --- Sopa de letras: the patio ---

const COURT =
  'A quiet patio in Seville on a warm morning, seen straight from the front: a plain wall washed in soft terracotta-rose, with a low dado of blue, white and yellow glazed tiles along its foot, a few glazed pots of green plants and red geraniums, and two boughs of a lemon tree with ripe lemons. A broad band of soft shade lies slantwise over the wall. Nobody there.'
const COURT_TALL =
  'The lemon boughs hang down only over the top 12% of the picture, from both upper corners. The tiled dado, the pots and a strip of pale stone floor lie in the lowest fifth. Everything between is only the plain, calm wall.'
const COURT_WIDE =
  'The lemon tree stands at the right edge, its boughs over the top right corner; at the left edge a tall narrow arched doorway with a wrought-iron gate into cool shade, and pots beside it. The middle two thirds are only the plain, calm wall, with the tiled dado and a strip of pale stone floor in the lowest sixth.'

// --- Acento: the fair, and Candela ---

const FAIR =
  'The April fair in Seville at night, seen straight from the front across an empty sandy street: in the distance a row of small striped canvas pavilions (casetas) in terracotta and cream, their fronts open and glowing warm yellow inside, a tall festive entrance arch outlined with small round bulbs, and strings of round paper lanterns in coral and cream. The sky is a calm, deep slate blue without a moon. Nobody there.'
const FAIR_TALL =
  'The pavilions and the arch lie in one low band between about 72% and 88% of the height, with the sandy street below them. Two strings of lanterns hang across the top 9% only. Everything between is only the plain, calm night sky.'
const FAIR_WIDE =
  'The entrance arch stands at the left edge and rises to about 35% of the height; the pavilions lie in a low band at the foot between about 68% and 86% of the height, taller at the right edge. The strings of lanterns hang at the far left and far right of the top. The middle half above the pavilions is only the plain, calm night sky.'

const DANCER_LOOK =
  'Candela, a proud, funny flamenco dancer of about fifty, sturdy and quick on her feet, with olive skin, black hair in a low bun with one big coral flower, round gold earrings, and a long deep-terracotta dress with three broad flounces and cream polka dots, black shoes; a made-up person'
const POSE_WORDS = [
  'standing ready, both hands on her hips, one knee a little bent, looking at the viewer with one eyebrow lifted',
  'stamping hard: the front foot just struck down with the skirt gathered up in one hand and swinging, the other arm curved high over her head, chin up',
  'the last pose of the dance, triumphant: both arms high in a curve with the hands turned, back arched, head thrown back a little, laughing',
  'shrugging kindly, both palms turned up at her sides, head tilted, a small forgiving smile',
]
const dancer = `A character sheet for a game: four full-length pictures of the same person side by side in one row, evenly spaced with clear empty space between them, feet on the same level and each the same scale: ${DANCER_LOOK}. From left to right: first ${POSE_WORDS[0]}; second ${POSE_WORDS[1]}; third ${POSE_WORDS[2]}; fourth ${POSE_WORDS[3]}. The whole figure from the hair to the shoes is in the picture, and no arm or skirt touches the next figure. The same person, clothes and colours in all four. A cut-out for a game, on a fully transparent background: no ground, no floor, no shadow, nothing behind it. ${SHEET_STYLE} ${NONE}`

// --- Palabras encadenadas: the country and the train ---

const LINE = `Along the foot of the picture, all the way from the left edge to the right edge, runs a railway embankment seen square from the side: its top is dead level, at exactly 88% of the picture’s height, one straight dark line of rail on a low band of ochre gravel, and nothing stands on it or in front of it. No train anywhere. The horizon is dead level.`
const STRIP =
  'A wide panoramic picture that will be cut to a strip a little more than twice as wide as it is tall, so the top tenth is only sky.'
const LANDS = [
  'The Spanish mountains early in the morning: great slate-blue and lilac peaks with a little snow, dark pine slopes, a stone village with a church tower on a hillside, a high stone viaduct far off.',
  'The wide plain of La Mancha at noon: ochre and straw-yellow wheat fields in broad bands, rows of olive trees and vines, three white windmills on a low ridge, a far-off castle, a big pale sky.',
  'The Mediterranean coast at sunset: orange groves with ripe fruit, white houses with terracotta roofs, a small bay with two fishing boats, umbrella pines, a deep blue-green sea, the sky in flat bands of coral and mustard.',
]
const SIDE = `Seen exactly square from the side, dead level, with no perspective, heading to the right, all its wheels standing on one level line at the bottom, the wheels’ undersides cut by nothing. A cut-out for a game, on a fully transparent background: no rails, no ground, no shadow, no smoke, nothing behind it. ${SHEET_STYLE} ${NONE} Landscape format, 3:2.`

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
  ...both(
    PATIO,
    scene(true, COURT, COURT_TALL),
    scene(false, COURT, COURT_WIDE),
  ),
  ...both(FERIA, scene(true, FAIR, FAIR_TALL), scene(false, FAIR, FAIR_WIDE)),
  [CANDELA]: {
    shape: 'landscape',
    size: `${DANCER.w}x${DANCER.h}`,
    ref: POSTER_REF,
    cutout: true,
    parts: POSES,
    prompt: dancer,
  },
  ...Object.fromEntries(
    PAISAJES.map((name, i) => [
      name,
      {
        shape: 'landscape' as const,
        size: `${PAISAJE.w}x${PAISAJE.h}`,
        // so that the rail lies level from one to the next
        gravity: 'south' as const,
        ref: POSTER_REF,
        prompt: [LANDS[i], LINE, STRIP, POSTER, NONE].join(' '),
      },
    ]),
  ),
  [LOCOMOTORA]: {
    shape: 'landscape',
    size: `${TREN.w}x${TREN.h}`,
    ref: POSTER_REF,
    cutout: true,
    level: '20%,95%',
    prompt: `A small, friendly Spanish steam engine of about 1925 with its short tender, in deep sea green with terracotta wheels and a mustard band, a round-topped chimney and a cab with an open window. ${SIDE}`,
  },
  [VAGON]: {
    shape: 'landscape',
    size: `${TREN.w}x${TREN.h}`,
    ref: [POSTER_REF, full(LOCOMOTORA)],
    cutout: true,
    level: '20%,95%',
    prompt: `One short railway carriage of about 1925 that belongs to the engine in the second reference image, drawn at the same scale and in the same colours and manner: a low, long wooden carriage body, one and a half to two times as wide as it is high. Along the top of its side, five equal small square windows, plain pale cream. Below them, over at least half of the side’s height and nearly its whole width, one large, perfectly plain, empty cream signboard with straight edges, on which a word will be written later. Terracotta below the sign, a dark slate-blue roof, gently curved, four small wheels in two pairs, and a short coupling bar at each end. The first reference image is for the poster’s style only. ${SIDE}`,
  },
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
