import {
  BORDERS,
  FIRST_STAMP,
  INKS,
  RULES,
  SHOWN,
  STAMP,
} from './camino-prompts.ts'
import {
  FIESTAS,
  MURAL,
  OFICIOS,
  fiestaPicture,
  oficioPicture,
} from './fiestas.ts'
import { POSTER_REF } from './museo-prompts.ts'
import type { StampPrompt } from './camino-prompts.ts'

// The prompts for data/fiestas.ts, read only by scripts/pictures.mjs: the
// stamps of the week's challenge, a set with the credential's own, and
// Sopa de letras' tile murals. The first mural is painted first, and the
// others take it as a second reference, so look at it before the rest.

const STAMPS: Record<string, string> = {
  nochevieja:
    'New Year’s Eve: a small white bowl with twelve green grapes, and behind it the round face of a tower clock with both hands at twelve and no numerals',
  reyes:
    'the Epiphany cake (roscón de Reyes): a golden ring cake with red and green candied fruit, a gold paper crown standing in its middle, and one star above',
  carnaval:
    'a carnival half-mask in terracotta and mustard with three tall feathers, and a few round pieces of confetti',
  fallas:
    'the Fallas of Valencia: a comic papier-mâché bull’s head in bright flat colours on top of a bonfire of broad flames, one firework burst above',
  'san-jordi':
    'the day of Sant Jordi: one red rose lying across a closed blue book, with a golden ear of wheat beside the rose',
  patios:
    'a whitewashed wall with five blue flower pots hung on it, full of red geraniums, and a small arched window',
  'san-juan':
    'a big bonfire burning on a beach at night, with one broad band of light on the dark sea behind it',
  velas:
    'three lit candles of different heights on the sill of an old stone window with a pointed arch, the night blue outside',
  paloma:
    'an old Madrid barrel organ (organillo) on two wheels with a crank, painted with flowers, a red carnation lying on top, one string of paper flags above',
  vendimia:
    'a wide wicker basket full of pale green sherry grapes with a big vine leaf, standing before a dark oak barrel',
  castanada:
    'a round black pan with holes, full of roasted chestnuts split open, over a small glowing brazier, with one autumn leaf',
  navidad:
    'a red poinsettia in a clay pot, a block of almond nougat (turrón) with a piece cut off beside it, and one star above',
}

const MURALS: Record<string, string> = {
  panadera:
    'a sturdy woman baker in a plain white headscarf and apron, sliding a round loaf into a domed brick oven with a long wooden peel, a basket of loaves beside her',
  pescador:
    'an old fisherman with a cap, sitting on an upturned boat on the beach mending a net, two big fish in a basket, the sea and one sail behind',
  alfarera:
    'a woman potter at her kick wheel, both hands round a tall jug, a shelf of finished jugs and bowls behind her',
  jardinero:
    'a gardener in a straw hat on a short ladder picking lemons from a round tree, a full basket at the foot of it',
  costurera:
    'a seamstress of about sixty with a bun, at an old sewing machine with a wheel, a long cloth flowing down to the floor, a cat asleep on it',
  pastor:
    'a shepherd in a wide-brimmed hat with a long crook, five sheep and a small dog, a hill with one oak behind',
  apicultora:
    'a woman beekeeper in a wide hat with a veil turned up, lifting a comb out of a wooden hive, three big bees, lavender in rows behind',
  guitarrero:
    'a guitar maker with a moustache and an apron at his bench, stringing a guitar that lies before him, two unfinished guitars hanging on the wall behind',
}

// What a mural is: painted tiles, but the page draws the joints between
// them itself, over its own nine by nine
// (a plainer description gave modern cartoons)
const TILES =
  'A picture painted by hand on glazed ceramic, as on the Catalan and Valencian trade tiles (rajoles d’oficis) of the eighteenth century: painted with a soft, loaded brush in thin cobalt washes of three or four strengths on milk-white tin glaze, the edges of the washes a little uneven and bled into the glaze, the drawing in fine, lively dark-blue brush lines that swell and thin. Mostly blue and white, with small touches of lemon yellow, leaf green and terracotta orange. The figure is naive and a little stiff, as folk painters drew, in plain old-fashioned country clothes; face and hands are left in the white of the glaze, the features a few small dabs of blue. Quiet humour in the pose alone. Not a modern cartoon, not a children’s-book or marker-pen drawing: no thick even outlines, no emphasis lines, no blushing cheeks, no big smile. The scene fills the whole square from edge to edge, with large plain areas of white, a simple ground line and a few small sponge-dabbed plants, and in each corner one small blue-and-yellow leaf ornament. Seen flat from the front, evenly lit, no gloss, no reflections, the glaze equally white right out to the edges. Do NOT draw any joints, grid lines, cracks or single tiles: the surface is one unbroken picture. No lettering, words or numbers, no signature and no frame. An original picture, not a copy of any artist’s work. Square format.'
const FIRST_MURAL = `.cache/pictures/${oficioPicture(OFICIOS[0])}.png`

export const FIESTA_PICTURES: Record<string, StampPrompt> = Object.fromEntries(
  FIESTAS.map((f, i) => [
    fiestaPicture(f),
    {
      shape: 'square',
      size: '320x320',
      ref: [POSTER_REF, FIRST_STAMP],
      cutout: true,
      level: '20%,95%',
      gravity: 'center',
      prompt: [
        `The stamp of a Spanish feast: ${STAMPS[f.id]}.`,
        STAMP,
        `The border: ${BORDERS[(i + 2) % BORDERS.length]}, in ${INKS[(i + 1) % INKS.length]}.`,
        'The second reference image is another stamp of the same series: match its manner, its ink and its border’s weight, not its subject.',
        SHOWN,
        RULES,
      ].join(' '),
    },
  ]),
)

export const MURAL_PICTURES = Object.fromEntries(
  OFICIOS.map((o, i) => [
    oficioPicture(o),
    {
      shape: 'square',
      size: `${MURAL}x${MURAL}`,
      ref: i ? [FIRST_MURAL] : undefined,
      prompt: [
        `A trade: ${MURALS[o.id]}.`,
        TILES,
        i
          ? 'The reference image is another picture of the same series: match its colours, its brush, its line and its corner ornaments exactly, not its subject.'
          : '',
      ]
        .join(' ')
        .trim(),
    },
  ]),
)
