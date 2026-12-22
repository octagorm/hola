import { POSTER, POSTER_REF } from './museo-prompts.ts'
import { PANEL, vineta } from './ordenLayout.ts'
import type { Pic } from './orden.ts'

// The prompts for Orden's vignettes (games/vinetas.tsx), read only by
// scripts/pictures.mjs: one for each picture a sentence's panel can have,
// as the panels of an aleluya cut and printed anew as small travel posters.
// A panel is shown without its colours until its sentence is right, so each
// has to read by its light and dark alone.

const SCENES: Record<Pic, string> = {
  casa: 'A whitewashed Spanish country house with a terracotta tiled roof, a sea-green door and a vine over it, a low wall and one dark cypress beside it, golden hills behind.',
  cafe: 'A white cup of coffee on its saucer, large, on a small round café table on a pavement, a curl of steam rising, a striped terracotta-and-cream awning above and a plain sunny square behind.',
  tren: 'A long cream-and-blue passenger train of the 1930s coming round a curve towards the viewer on a stone viaduct, dry golden hills behind.',
  sol: 'A great low sun in cream and mustard over a quiet beach, one striped parasol with an empty deckchair, a flat blue sea.',
  gato: 'A black cat sitting upright on a sunny white wall beside a terracotta pot of geraniums, its tail hanging down, looking at the viewer.',
  perro:
    'A cheerful brown-and-white dog trotting along a country road with a stick in its mouth, seen from the side, olive trees behind.',
  mesa: 'A table laid for supper on a terrace, seen from the side: a cream cloth, a loaf, a jug, two glasses and a bowl of oranges, vine leaves above and dark hills in the evening behind.',
  luna: 'A big pale full moon over the dark rooftops and chimneys of a sleeping Spanish town, one window lit.',
  lluvia:
    'A person seen from behind under a large dark umbrella, walking down a wet cobbled street in the rain, the rain as flat slanting strokes, one warm shop window reflected on the stones.',
  mercado:
    'A market stall under a striped awning, with crates of oranges, lemons, tomatoes and aubergines in bold heaps, and a pair of scales.',
  reloj:
    'A town hall’s square clock tower against the sky, its large round clock face with plain hands and simple marks in place of numerals, two swallows flying past.',
  molino:
    'One white windmill of La Mancha with a dark conical roof and great lattice sails, on a golden ridge, seen from a little below.',
  libro:
    'An open book with blank pages lying on a desk by a window, with a pair of round spectacles and a small green lamp, dusk outside.',
  mar: 'A small sailing boat with one cream sail on a deep blue sea, broad flat waves, a white lighthouse on a headland far off.',
  iglesia:
    'A small white village church with a bell gable and an open dark doorway, on an empty sunny square with one orange tree.',
  coche:
    'A small rounded cream-coloured car of the 1950s driving along a winding coast road with a white kerb, the sea below, seen from the side.',
}

const RULES =
  'One bold subject, large in the picture and plain at a glance even at the size of a stamp, with strong contrast of light against dark so that it would read as well in black and white. It will be cut to a panel a little wider than the picture, so keep the subject in the middle and nothing that matters at the very top or bottom. No lettering, words or numbers anywhere, no signature, no frame or border. An original picture. Landscape format, 3:2.'

export const ORDEN_PICTURES = Object.fromEntries(
  Object.entries(SCENES).map(([pic, scene]) => [
    vineta(pic as Pic),
    {
      shape: 'landscape' as const,
      size: `${PANEL.w}x${PANEL.h}`,
      ref: POSTER_REF,
      prompt: [scene, POSTER, RULES].join(' '),
    },
  ]),
)
