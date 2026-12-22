// Hola's painted pictures: each made with the image tool of the Codex CLI
// (scripts/image.mjs, on the ChatGPT plan) from a plain description, with
// the travel poster in design/sketches/reiseplakat.jpg as a reference for
// the style. The full-size paintings are kept in .cache/pictures/ (megabytes each; delete one there
// to paint it again), and --web cuts each to the
// shape it is shown in, saves it as public/<name>.webp and lists the names
// made in src/app/data/pictures.ts, so the page shows a picture only once
// it is there, and its drawing until then.
//
//   node scripts/pictures.mjs [names or prefixes…]   paint those missing
//                                                    (without any, all)
//   node scripts/pictures.mjs --list                 what is painted, and not
//   node scripts/pictures.mjs --web                  make the .webp files
//   node scripts/pictures.mjs --mouths [prefixes…]   paint the speakers'
//                                                    open mouths (then --web)
//
// A name is the picture's path under public/ without its ending:
// stories/viaje/viaje-madrid is the first chapter of El viaje. Each painting
// takes a minute or two and counts against the ChatGPT plan's limits; three
// are made at once.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  MUSEO_PICTURES,
  POSTER,
  POSTER_REF,
} from '../src/app/data/museo-prompts.ts'
import { PARK, PLACES, SQUARE } from '../src/app/data/taxi.ts'
import { RASTRO_PICTURES } from '../src/app/data/rastro-prompts.ts'
import { TAPAS_PICTURES } from '../src/app/data/tapas-prompts.ts'
import { CASO_PICTURES } from '../src/app/data/caso-prompts.ts'
import { PALABRAS_PICTURES } from '../src/app/data/palabras-prompts.ts'
import { NUMEROS_PICTURES } from '../src/app/data/numeros-prompts.ts'
import { HOME_PICTURES } from '../src/app/data/home-prompts.ts'
import { ICON_PICTURES } from '../src/app/data/icon-prompts.ts'
import { FONDO_PICTURES } from '../src/app/data/fondos-prompts.ts'
import { ORDEN_PICTURES } from '../src/app/data/orden-prompts.ts'
import { CAMINO_PICTURES } from '../src/app/data/camino-prompts.ts'
import {
  FIESTA_PICTURES,
  MURAL_PICTURES,
} from '../src/app/data/fiestas-prompts.ts'

const FULL = '.cache/pictures'
const WEB = 'public'
const LIST = 'src/app/data/pictures.ts'

// A chapter's picture is a strip above its text: up to 820 CSS pixels wide
// and about 300 high, so twice that for sharp screens, and a little taller
// so that a phone, which cuts it narrower, keeps the middle
const STRIP = '1640x720'
const WIDE =
  'A wide panoramic picture: it will be cut to a strip a little more than twice as wide as it is tall, so keep everything that matters in the middle band, with only sky above and ground below.'
const NONE =
  'No lettering, signs, logos or text anywhere in the picture, no frame and no border.'

// The look of each story: every painting is a travel poster (POSTER, after
// design/sketches/reiseplakat.jpg), with a few words of its own for each
const LOOK = {
  quijote: {
    ref: POSTER_REF,
    style: `${POSTER} La Mancha around 1600: a wide dry plain of ochre and sand under a big sky, white windmills, a few holm oaks. Gentle and a little comic, never grand: an old book's story told on a poster.`,
  },
  viaje: {
    ref: POSTER_REF,
    style: POSTER,
  },
  leyendas: {
    ref: POSTER_REF,
    style: `${POSTER} These are romantic, eerie legends, mostly at dusk or by moonlight: deep slate blue, dusky violet and sand, with one warm light where there is one. Never gory: no blood and no wounds shown.`,
  },
  caso: {
    ref: POSTER_REF,
    style: `${POSTER} Cadaqués in Catalonia: white houses with blue doors, terracotta roofs, pink bougainvillea and a deep blue sea. Friendly and calm. No speech balloons.`,
  },
}

// Who comes back in the mystery's pictures, the same each time
const GARRIDO =
  'Inspector Garrido, a man of about fifty in a tan trench coat and a brown fedora, with a magnifying glass or a small notebook'
const NARCIS =
  'old Narcís, a retired fisherman of eighty with white hair, a grey flat cap and a navy jersey'
const LAIA =
  'Laia, a young woman in her twenties in a blue headscarf and a striped top'
const CAT = 'a fat ginger-and-white cat with long white whiskers'

// What each chapter's picture shows
const QUIJOTE =
  'Don Quijote, a tall, very thin old gentleman with a long grey moustache and pointed beard, in old, ill-fitting armour and an old helmet with a visor patched with pasteboard'
const ROCINANTE =
  'Rocinante, his old nag: a thin, bony, tired horse of a dull grey-brown, its ribs and hip bones plainly showing, its neck long and its head hanging low, nothing like a fine white steed'
const SANCHO =
  'Sancho Panza, a short, round, cheerful peasant in a brown smock and a straw hat, on a small grey donkey'
const CHAPTERS = {
  quijote: {
    hidalgo:
      'A plain whitewashed room in a village house in La Mancha, at night by a single oil lamp: a tall, very thin old gentleman with a long grey moustache in a worn dressing gown, sitting in a high chair, utterly lost in a big old book of knights, with tall piles of such books all around him and on the floor, and an old lance and a rusty shield hanging on the wall.',
    dulcinea: `A sunny dirt road out of a white village in La Mancha in the morning: ${QUIJOTE}, proudly riding out on ${ROCINANTE}, and in a field beside the road a sturdy young peasant woman with a basket, who does not notice him at all.`,
    venta: `A poor roadside inn of La Mancha at sunset, a low white house with a well and a trough in the yard: ${QUIJOTE} on ${ROCINANTE} at the gate, looking at it as if it were a castle, and a fat innkeeper in an apron at the door, trying not to laugh.`,
    sancho: `A village street of La Mancha at dawn: ${QUIJOTE} on ${ROCINANTE} and beside him ${SANCHO}, with a bag and a wineskin, the two setting off together down the road out of the village.`,
    molinos: `The plain of Campo de Criptana on a windy day: a row of tall white windmills with dark conical roofs and great turning sails on a ridge, ${QUIJOTE} on ${ROCINANTE} charging at them with his lance lowered, and ${SANCHO} far behind, his arms raised in alarm.`,
  },
  viaje: {
    'viaje-madrid':
      'The Puerta del Sol in Madrid on a sunny morning: the old Casa de Correos with its clock tower, the Kilómetro Cero plaque set in the paving stones, a tall grey-haired Norwegian woman in her sixties pulling a big suitcase and holding a long closed black umbrella, plainly seen, in her other hand, greeting a small dark-haired Spanish woman of the same age, and at the edge a café table with a cup of thick hot chocolate and churros.',
    'viaje-cordoba':
      'Inside the Mezquita of Córdoba: rows of red-and-white striped double arches on slender columns going back like a forest of stone, one shaft of sunlight across the floor, and through a far arch a glimpse of orange trees in the courtyard.',
    'viaje-sevilla':
      'Triana in Seville at night: the iron Triana bridge over the Guadalquivir, its lights reflected in the dark water, and in front the silhouettes of a guitarist on a chair and a flamenco dancer in a flounced dress with a red fan.',
    'viaje-granada':
      'The Alhambra glowing red at sunset, seen from the Mirador de San Nicolás, with the white houses of the Albaicín below it and the snowy Sierra Nevada behind; in the foreground, on a bar counter, two small glasses of beer and a little plate of tapa.',
    'viaje-murcia':
      'A fruit stall in the huerta of Murcia: crates of apricots, peaches and lemons, lemon trees and green fields behind and dry mountains far off, and in front a plate of paparajotes, lemon leaves fried in batter, one green leaf showing at the end of each.',
    'viaje-alicante':
      'Alicante on the night of San Juan: the Explanada promenade with its palm trees and its wavy mosaic paving in red, black and cream, the castle of Santa Bárbara on its rocky mountain above, a palm-shaped firework bursting over it, and far off a big colourful papier-mâché figure burning in a bonfire.',
    'viaje-valencia':
      'A wide paella pan cooking over an orange-wood fire in the Valencian huerta on a Sunday, a white farmhouse with a steep thatched roof and orange trees behind, wooden spoons ready on a table under a vine.',
    'viaje-barcelona':
      "Inside Gaudí's Sagrada Família in Barcelona: tall pale columns branching like trees up to the vaulted ceiling, and light through the stained glass falling in green and blue patches on one side and red and orange on the other.",
    'viaje-cadaques':
      'Cadaqués on the Costa Brava: white houses climbing to the church on the hill, blue-and-white fishing boats drawn up on a pebble beach, rocks in the clear sea, and a black umbrella blown away by the wind, flying out over the bay.',
    'viaje-creus':
      'Cap de Creus at dawn: wind-carved rocks, the white lighthouse on the headland, the sun rising red and gold out of the sea, and two small women seen from behind, holding hands on the rocks.',
  },
  leyendas: {
    'leyendas-monte':
      'Two riders, a young nobleman and a young noblewoman in medieval dress, riding home at dusk along the river Duero near Soria, below a ruined Templar church on a bare hill, a few hounds trotting after them.',
    'leyendas-banda':
      'A great hall of an old Castilian palace at night: a young man and a young woman in medieval dress by a large stone fireplace, he offering her a small jewel, and through a tall window the dark hill under the moon.',
    'leyendas-difuntos':
      'A medieval bedroom by moonlight on the night of All Souls: a young woman sitting up in a canopied bed, frightened, the door ajar onto darkness, and on the floor by the bed a torn blue silk band.',
    'leyendas-ciervo':
      'A medieval hunt in the hills of Soria: a deer fleeing into a wood of tall poplars towards a hidden spring, a young nobleman on horseback behind it, and an old huntsman raising his hand to warn him.',
    'leyendas-ojos':
      'A spring among the rocks in a poplar wood: a pale woman with long golden hair sitting on the stones at the edge of the water, her green eyes looking out, silver rings spreading on the dark water.',
    'leyendas-manrique':
      'A young nobleman, alone, in the ruined Romanesque cloister of an old monastery under a full moon, and far off among the trees beyond the arches something white, half seen.',
    'leyendas-rayo':
      'A single moonbeam falling through the branches of the poplars by a river at night, lighting a pale patch on the ground, and a young nobleman standing still before it.',
    'leyendas-nochebuena':
      "Christmas Eve outside the convent church of Santa Inés in Seville, at night, a few lanterns: two men carrying an old blind organist in a chair to the church's door.",
    'leyendas-misa':
      'The organ loft of a convent church by candlelight on Christmas Eve: an old blind organist at the keys of a great organ with tall pipes, his daughter standing in the shadows behind him.',
    'leyendas-organo':
      'A dark convent church at night: a young novice nun stepping back in awe from an old organ that plays by itself, and at its keys a faint pale figure.',
  },
  caso: {
    'caso-puerto': `The harbour of Cadaqués on a windy morning with whitecaps on the sea: ${NARCIS} at his blue door with his arms spread in dismay, ${GARRIDO} looking closely at an empty table by a closed window, and the white church of Santa Maria on the hill behind.`,
    'caso-chiringuito': `An empty beach bar on a pebble beach in the wind: Montse, a woman in her forties in an apron, behind the counter, pointing up towards the church on the hill, and ${GARRIDO} with a cup of coffee and his notebook.`,
    'caso-iglesia': `The steps of the white church above the town: Remei, a lively woman in her seventies with a grey bun and a cardigan, talking eagerly to ${GARRIDO}; beside her ${CAT}, asleep in the sun with one eye open; the bay far below.`,
    'caso-mercado': `A fish stall at a Monday market by the sea, under a striped awning: Quim, an old fisherman with a beret and a big grey moustache, laughing behind crates of fish on ice, ${GARRIDO} at the stall, and fishing boats tied up in the wind behind.`,
    'caso-hotel': `A hotel terrace high over the bay: Puig, a refined man with silver hair in a linen suit, at a table full of breakfast plates, a waiter in a white jacket, ${GARRIDO} standing with his notebook, and far below on the harbour road a tiny young woman in a blue headscarf hurrying up from the harbour.`,
    'caso-relojeria': `A small, dim watchmaker's shop whose walls are covered in ordinary round clocks: Jordi, a shy young watchmaker with a loupe on his forehead and an apron, blushing at his workbench, a small framed photograph on the wall, and ${GARRIDO} at the counter.`,
    'caso-portlligat': `The rocky path above the little bay of Portlligat, with fishing boats in the bay and a few whitewashed houses: ${LAIA} walking away with ${CAT} at her heels, and ${GARRIDO} behind her, looking out at the empty sea.`,
    'caso-playa': `Late afternoon at the beach bar after the wind has dropped, the sea calm and golden: ${NARCIS} holding a gold pocket watch to his ear and smiling, ${LAIA} beside him, ${GARRIDO} closing his notebook, and ${CAT} asleep on a chair.`,
  },
}

// Every picture by its name: the shape it is painted in (landscape,
// portrait or square), the size it is cut to, the sketch whose style it
// follows if any, and its description
const PICTURES = Object.fromEntries(
  Object.entries(CHAPTERS).flatMap(([story, chapters]) =>
    Object.entries(chapters).map(([id, subject]) => [
      `stories/${story}/${id}`,
      {
        shape: 'landscape',
        size: STRIP,
        ref: LOOK[story].ref,
        prompt: `${subject} ${LOOK[story].style} ${WIDE} ${NONE}`,
      },
    ]),
  ),
)

// Taxi's town (games/taxi.tsx): one square map, seen from straight above,
// that the game turns and slides under the taxi, at up to about 3 CSS
// pixels to the town's unit of lib/taxi.ts (the map is 432 units square),
// so twice that or more for sharp screens. The game draws its streets
// faintly over it and puts its own signs on the places, so the painting
// has no lettering, and its grid has to be where lib/taxi.ts has it: five
// streets each way at one sixth, two sixths, … five sixths of the width,
// 16 units of 432 wide, with the places (data/taxi.ts) in the corner lots
// they are in there.
const ORD = ['first', 'second', 'third', 'fourth']
const CORNER = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
const BUILDING = {
  bank: 'a bank, a stately building with a flat dark slate roof and a square skylight',
  bar: 'a bar, a small building with a terrace of café tables under round red-and-cream umbrellas on its two street sides',
  church:
    'a church, a cross-shaped roof of pale stone with a small round dome where the arms meet and a square bell tower',
  cinema:
    'a cinema, a flat plum-coloured roof with a red-and-cream striped awning along the street',
  hotel:
    'a hotel, a cream building with a roof terrace and a small turquoise pool',
  hospital: 'a hospital, an H-shaped white building round small lawns',
  pharmacy: 'a pharmacy, a small building with a green cross on its roof',
  market:
    'a covered market, a roof of long red-and-cream and green-and-cream striped awnings',
  museum:
    'a museum, a classical cream building round a square courtyard garden with a colonnade',
  station:
    'a small railway station, a long iron-and-glass roof over its platforms',
}
const blockOf = (b) =>
  `the block in the ${ORD[b.bx]} column and ${ORD[b.by]} row`
const BLOCKS = [...new Set(PLACES.map((p) => `${p.lot.bx},${p.lot.by}`))].map(
  (key) => {
    const here = PLACES.filter((p) => `${p.lot.bx},${p.lot.by}` === key).sort(
      (a, b) => a.lot.q - b.lot.q,
    )
    return `in ${blockOf(here[0].lot)}, ${here
      .map((p) => `${BUILDING[p.kind]} (its ${CORNER[p.lot.q]} lot)`)
      .join('; ')}`
  },
)
const TOWN = `A town plan of a small Spanish town quarter seen from straight above, as on a map: roofs, streets and treetops seen from directly overhead, with no perspective, no horizon and no sides of buildings showing. The streets form an exact square grid that must be kept precisely: five straight streets run from top to bottom and five from left to right, all of the same width, about one twenty-seventh of the picture's width, with their centre lines at exactly one sixth, two sixths, three sixths, four sixths and five sixths of the way across and down. They cross at twenty-five crossings, each with zebra crossings on its sides; the outermost streets close the grid as a ring, and no street goes beyond them. Inside the ring are sixteen equal square blocks, four by four, each edged with a narrow pale pavement and divided into four equal square corner lots, most of them houses with hipped terracotta tile roofs, now and then a small courtyard with a tree. Outside the ring, filling the outer sixth of the picture on every side, a belt of gardens with rows of round plane trees. Counting blocks from the top left, ${blockOf(SQUARE)} is the town square: open pale paving with a round fountain in the middle and a tree at each corner; and ${blockOf(PARK)} is a small park of lawns with two crossing gravel paths and round trees. Ten buildings stand out from the houses, each filling exactly one corner lot of its block: ${BLOCKS.join('; and ')}. The streets are empty: no cars and no people. Soft morning light with short shadows.`
// Painted from the town the game draws itself (scripts/taxi-layout.mjs),
// since from words alone the grid came out too large for the picture
PICTURES['taxi/map'] = {
  shape: 'square',
  size: '2048x2048',
  ref: ['design/sketches/taxi-layout.png', POSTER_REF],
  prompt: `The first attached image is the exact plan of the town to paint: follow its layout precisely, as a tracing. Keep every street, crossing, block, lot, the belt of gardens round the outside, the square, the park and each special building exactly where it is in the plan and at the same size, so that the painting could be laid over the plan and every street would match; do not add, move, widen or extend any street, and keep the garden belt as wide as in the plan. Take only the style from the second attached image. ${TOWN} ${POSTER} Square format. ${NONE}`,
}

// Tu museo's pictures, a print for each theme (data/museo-prompts.ts)
Object.assign(PICTURES, MUSEO_PICTURES)
// El Rastro's stalls, sellers and wares (data/rastro-prompts.ts): a
// `cutout` is painted on a transparent background and trimmed, and a sheet
// with `parts` is cut apart into one picture for each
Object.assign(PICTURES, RASTRO_PICTURES)
// Tapas's bar, guests and drinks and dishes (data/tapas-prompts.ts)
Object.assign(PICTURES, TAPAS_PICTURES)
// El caso del reloj perdido's cast, a sheet of four faces for each who
// speaks (data/caso-prompts.ts)
Object.assign(PICTURES, CASO_PICTURES)
Object.assign(PICTURES, PALABRAS_PICTURES)
Object.assign(PICTURES, NUMEROS_PICTURES)
// The home page's scene at four times of day (data/home-prompts.ts)
Object.assign(PICTURES, HOME_PICTURES)
// The home page's small squares, a story's and a game's (data/icon-prompts.ts)
Object.assign(PICTURES, ICON_PICTURES)
// The credential's stamps, a cut-out for each town (data/camino-prompts.ts),
// set in the middle of their square rather than standing on its foot
Object.assign(PICTURES, CAMINO_PICTURES)
// The backgrounds and figures of the games in data/fondos-prompts.ts, the
// stamps of the week's challenge and Sopa de letras' murals
// (data/fiestas-prompts.ts), and Orden's vignettes (data/orden-prompts.ts)
Object.assign(PICTURES, FONDO_PICTURES)
Object.assign(PICTURES, FIESTA_PICTURES, MURAL_PICTURES)
Object.assign(PICTURES, ORDEN_PICTURES)

const full = (name) => `${FULL}/${name}.png`
// A picture may take more than one reference, such as another painting
// it must match
const refs = (name) => [PICTURES[name].ref ?? []].flat()

function paint(name) {
  const p = PICTURES[name]
  mkdirSync(dirname(full(name)), { recursive: true })
  return new Promise((resolve) => {
    const child = spawn(
      'node',
      [
        'scripts/image.mjs',
        '--out',
        full(name),
        '--shape',
        p.shape,
        ...refs(name).flatMap((r) => ['--ref', r]),
        ...(p.cutout ? ['--transparent'] : []),
        p.prompt,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    )
    let err = ''
    child.stderr.on('data', (d) => (err += d))
    child.on('close', (code) => {
      console.log(
        code === 0 ? `painted ${name}` : `failed ${name}: ${err.trim()}`,
      )
      resolve()
    })
  })
}

// Cut from the middle (or `gravity`) to the shape it is shown in; a cut-out
// (with `level`, its faintest specks cleared first) trimmed to
// what it shows and fitted into its size, standing on the bottom edge; a
// sheet cut apart into its parts first
function forWeb(name) {
  const p = PICTURES[name]
  const out = (n) => {
    mkdirSync(dirname(`${WEB}/${n}.webp`), { recursive: true })
    return `${WEB}/${n}.webp`
  }
  const webp = ['-quality', '80', '-strip']
  // a sheet's parts come already cut to one box, which trimming would undo
  const fit = (input, n, gravity, trim = true) =>
    execFileSync('magick', [
      ...input,
      ...(p.level ? ['-channel', 'A', '-level', p.level, '+channel'] : []),
      ...(trim ? ['-trim', '+repage'] : []),
      '-resize',
      p.size,
      '-background',
      'none',
      '-gravity',
      gravity,
      '-extent',
      p.size,
      ...webp,
      out(n),
    ])
  if (p.parts) {
    const boxes = figures(full(name), p.parts.length)
    // the same scale for every part, each standing on the same line
    const w = Math.max(...boxes.map((b) => b.w))
    const h = Math.max(...boxes.map((b) => b.h))
    p.parts.forEach((part, i) => {
      const b = boxes[i]
      fit(
        [
          full(name),
          '-crop',
          `${b.w}x${b.h}+${b.x}+${b.y}`,
          '+repage',
          '-background',
          'none',
          '-gravity',
          'south',
          '-extent',
          `${w}x${h}`,
        ],
        `${name}-${part}`,
        'south',
        false,
      )
      console.log(out(`${name}-${part}`))
    })
    return
  }
  if (p.cutout) fit([full(name)], name, p.gravity ?? 'south')
  else
    execFileSync('magick', [
      full(name),
      '-resize',
      `${p.size}^`,
      '-gravity',
      p.gravity ?? 'center',
      '-extent',
      p.size,
      ...webp,
      out(name),
    ])
  console.log(out(name))
}

// The figures on a transparent sheet, left to right: the largest shapes
// that are not see-through, or the sheet in even columns if they cannot be
// told apart
function figures(file, n) {
  const report = execFileSync(
    'magick',
    [
      file,
      '-alpha',
      'extract',
      '-threshold',
      '50%',
      '-define',
      'connected-components:verbose=true',
      '-define',
      'connected-components:area-threshold=2000',
      '-connected-components',
      '8',
      'null:',
    ],
    { encoding: 'utf8' },
  )
  const found = report
    .split('\n')
    .map((l) =>
      l.match(
        /^\s*\d+: (\d+)x(\d+)\+(\d+)\+(\d+) \S+ (\d+) (?:gray|srgb)\(255/,
      ),
    )
    .filter(Boolean)
    .map((m) => ({ w: +m[1], h: +m[2], x: +m[3], y: +m[4], area: +m[5] }))
    .sort((a, b) => b.area - a.area)
    .slice(0, n)
    .sort((a, b) => a.x - b.x)
  if (found.length === n) return found
  console.log(`${file}: ${found.length} figures found, not ${n}; cut evenly`)
  const [W, H] = execFileSync(
    'magick',
    ['identify', '-format', '%w %h', file],
    {
      encoding: 'utf8',
    },
  )
    .split(' ')
    .map(Number)
  return Array.from({ length: n }, (_, i) => ({
    w: Math.floor(W / n),
    h: H,
    x: Math.floor((W / n) * i),
    y: 0,
  }))
}

// The talking faces. A sheet's talking bust is never quite its waiting
// one (the head turned a little, set higher or lower), so shown in turn
// the whole head jumped. So the waiting face is painted again as an edit
// with the mouth open, and only the mouth is taken from that (as Puppet
// Theater does): --mouths paints the edits, from the waiting faces in
// public/, and --web makes each talking face the edit's mouth alone, clear
// around it, to show over the waiting face (scripts/mouths.py). Delete an
// edit to paint it again.
const MOUTH =
  'Keep everything in this image exactly the same: the same person, pose, position and size on the canvas, colours, lighting, flat poster style, paper grain and transparent background. ' +
  'Change only the mouth: open it as if in the middle of saying a word, showing a dark mouth opening. Nothing else may move or change.'
const speakers = () =>
  Object.keys(PICTURES).filter((n) => PICTURES[n].parts?.includes('talk'))
// the face the talking one is made from: the first on the sheet
const waiting = (n) => `${WEB}/${n}-${PICTURES[n].parts[0]}.webp`
const mouthEdit = (n) => `${FULL}/${n}-mouth.png`

function paintMouth(n) {
  // the waiting face in the middle of a square canvas, as the edit's ground
  const ground = `.cache/mouths/${n}.png`
  mkdirSync(dirname(ground), { recursive: true })
  const [w, h] = execFileSync(
    'magick',
    ['identify', '-format', '%w %h', waiting(n)],
    { encoding: 'utf8' },
  )
    .split(' ')
    .map(Number)
  const side = Math.max(w, h)
  execFileSync('magick', [
    waiting(n),
    '-background',
    'none',
    '-gravity',
    'center',
    '-extent',
    `${side}x${side}`,
    '-resize',
    '1024x1024',
    ground,
  ])
  return new Promise((resolve) => {
    const child = spawn(
      'node',
      [
        'scripts/image.mjs',
        '--out',
        mouthEdit(n),
        '--shape',
        'square',
        '--transparent',
        '--edit',
        ground,
        MOUTH,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    )
    let err = ''
    child.stderr.on('data', (d) => (err += d))
    child.on('close', (code) => {
      console.log(
        code === 0 ? `painted ${n}-mouth` : `failed ${n}-mouth: ${err.trim()}`,
      )
      resolve()
    })
  })
}

function talking(n) {
  try {
    execFileSync(
      'uv',
      [
        'run',
        'scripts/mouths.py',
        waiting(n),
        mouthEdit(n),
        `${WEB}/${n}-talk.webp`,
      ],
      { stdio: 'inherit' },
    )
  } catch {
    console.log(`${n}: the sheet's own talking face kept`)
  }
}

const painted = () => Object.keys(PICTURES).filter((n) => existsSync(full(n)))
// The names a page asks for: a sheet's parts in place of the sheet
const shown = (names) =>
  names.flatMap((n) =>
    PICTURES[n].parts ? PICTURES[n].parts.map((part) => `${n}-${part}`) : [n],
  )

if (process.argv.includes('--list')) {
  for (const n of Object.keys(PICTURES))
    console.log(`${existsSync(full(n)) ? 'painted' : 'missing'}  ${n}`)
  for (const n of speakers())
    console.log(
      `${existsSync(mouthEdit(n)) ? 'painted' : 'missing'}  ${n}-mouth`,
    )
} else if (process.argv.includes('--mouths')) {
  const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const queue = speakers().filter(
    (n) =>
      (!asked.length || asked.some((a) => n.startsWith(a))) &&
      existsSync(waiting(n)) &&
      !existsSync(mouthEdit(n)),
  )
  console.log(`${queue.length} mouths to paint`)
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) await paintMouth(queue.shift())
    }),
  )
} else if (process.argv.includes('--web')) {
  const made = painted()
  for (const n of made) forWeb(n)
  for (const n of speakers().filter((n) => existsSync(mouthEdit(n)))) talking(n)
  writeFileSync(
    LIST,
    `// The pictures painted so far (scripts/pictures.mjs --web writes this
// file), each in public/ as <name>.webp; a page shows its drawing for one
// not yet made
export const PICTURES: ReadonlySet<string> = new Set(${JSON.stringify(shown(made), null, 2)})
`,
  )
  execFileSync('npx', ['prettier', '--write', LIST], { stdio: 'ignore' })
  console.log(`${shown(made).length} pictures listed in ${LIST}`)
} else {
  const asked = process.argv.slice(2)
  const names = Object.keys(PICTURES)
  for (const a of asked)
    if (!names.some((n) => n.startsWith(a)))
      throw new Error(`No such picture: ${a}`)
  const queue = names.filter(
    (n) =>
      (!asked.length || asked.some((a) => n.startsWith(a))) &&
      !existsSync(full(n)),
  )
  console.log(`${queue.length} to paint`)
  const run = (list) =>
    Promise.all(
      Array.from({ length: 3 }, async () => {
        while (list.length) await paint(list.shift())
      }),
    )
  // Those that follow another painting wait until it is made
  const ready = (n) => refs(n).every((r) => existsSync(r))
  const later = queue.filter((n) => !ready(n))
  await run(queue.filter(ready))
  for (const n of later.filter((n) => !ready(n)))
    console.log(
      `skipped ${n}: ${refs(n).find((r) => !existsSync(r))} is missing`,
    )
  await run(later.filter(ready))
}
