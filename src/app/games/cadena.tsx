import { Fragment, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Delete } from 'lucide-react'
import { LOCOMOTORA, PAISAJE, PAISAJES, TREN, VAGON } from '../data/fondos'
import { PICTURES } from '../data/pictures'
import { WORDS, meaning } from '../data/words'
import {
  LENGTH,
  LONGER,
  choices,
  extend,
  fitting,
  follows,
  link,
  nextOf,
  plan,
} from '../lib/cadena'
import { letters, syllables } from '../lib/spanish'
import { blip } from '../lib/sound'
import { say } from '../lib/speech'
import { useStore } from '../lib/store'
import { kindFor } from '../quiz'
import { TodayNext, useBack } from '../daily'
import { Es, KEY_ROWS, Speak, useFont, useLetterKeys } from '../ui'
import type { CSSProperties } from 'react'
import type { Word } from '../data/words'
import type { Bank } from '../lib/bank'
import './cadena.css'

// Palabras encadenadas: a chain of words, each beginning with the last
// syllable of the one before (casa → sábado → domingo …). The chain is
// found among her words before the game starts (lib/cadena.ts); each link
// gives the meaning of a word that fits as the clue, and any of Hola's
// words that fits counts. The chain is a train, on its way from the
// mountains over La Mancha to the sea: each word made is a carriage coupled
// on behind the last, so the engine is at the left and the train reads as
// the chain does, the two syllables alike on each side of the coupling. A
// carriage's windows are lit when its word was made without help.

const FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,900&family=Figtree:wght@400;500;600;700;800&display=swap'

// How a link was made: typed, or picked from four, without help; with
// letters given or a wrong pick first; or shown
type How = 'start' | 'typed' | 'picked' | 'helped' | 'shown'

interface Link {
  w: Word
  how: How
}

// The colours of the four words to pick from, as luggage labels
const HUES = ['red', 'ochre', 'cream', 'green']

const CLEAN: Array<How> = ['typed', 'picked']

// Typed, or picked from four: a word whose saying has held a while is
// typed, as in the other practice; a weaker one, or one not met, picked
const typedFor = (bank: Bank, w: Word) =>
  !!bank.cards[w.id] &&
  kindFor('decir', bank.cards[w.id], false, w) === 'escribir'

export default function Cadena() {
  useFont(FONTS)
  const { bank } = useStore()
  const [game, setGame] = useState(() => ({
    n: 0,
    links: LENGTH,
    path: plan(bank, Date.now()),
  }))
  return (
    <div className="en-viaje">
      {game.path ? (
        <Game
          key={game.n}
          start={game.path}
          links={game.links}
          onAgain={(links) =>
            setGame((g) => ({
              n: g.n + 1,
              links,
              path: plan(bank, Date.now(), Math.random, links),
            }))
          }
        />
      ) : (
        <>
          <Scene chain={[]} links={LENGTH} />
          <main className="en-col">
            <section className="en-panel en-card">
              <p className="kick">Todavía no</p>
              <h2>Toget trenger flere ord</h2>
              <p>Lær noen nye ord først, så kan de kobles på.</p>
              <div className="en-acts">
                <a className="en-btn" href="#nuevas">
                  Lær nye ord
                </a>
                <a className="en-link" href="#">
                  Til forsiden
                </a>
              </div>
            </section>
          </main>
        </>
      )}
    </div>
  )
}

function Game({
  start,
  links,
  onAgain,
}: {
  start: Array<Word>
  // How many words to couple on: LENGTH, or LONGER for the longer trip
  links: number
  onAgain: (links: number) => void
}) {
  const { bank, record, offer, points, setBest, played } = useStore()
  // The words planned, the chain made so far among them
  const [path, setPath] = useState<Array<Word>>(start)
  const [chain, setChain] = useState<Array<Link>>(() => [
    { w: start[0], how: 'start' },
  ])
  const [typed, setTyped] = useState('')
  // Letters of the word given away, after the syllable
  const [hint, setHint] = useState(0)
  const [wrong, setWrong] = useState<Array<string>>([])
  const [note, setNote] = useState<{ text: string; ok?: boolean } | null>(null)
  // A word shown when she did not know it, until she goes on
  const [shown, setShown] = useState<Word | null>(null)
  const [end, setEnd] = useState<{ score: number; before: number } | null>(null)
  const pool = useMemo(
    () => WORDS.filter((w) => bank.cards[w.id]),
    [bank.cards],
  )

  const k = chain.length
  const want = path.at(k)
  const last = chain[chain.length - 1].w
  const syl = link(last.bare)
  // Typed or picked, decided when the link comes up
  const [typing, setTyping] = useState(() =>
    start[1] ? typedFor(bank, start[1]) : true,
  )
  const [opts, setOpts] = useState<Array<Word>>(() =>
    start[1] ? choices(start[1], [start[0]], pool) : [],
  )
  // What is typed as of the last key, since keys can come faster than the
  // page is drawn again
  const live = useRef('')

  // The letters she need not type: the syllable, and any given away
  const lockedLen = want
    ? Math.max(letters(syl).length, letters(syl).length + hint)
    : 0
  const locked = want
    ? hint
      ? letters(want.bare).slice(0, lockedLen)
      : letters(syl)
    : ''

  // On to the next link, or the end
  const advance = (made: Array<Link>, route: Array<Word>) => {
    setChain(made)
    setPath(route)
    setTyped('')
    live.current = ''
    setHint(0)
    setWrong([])
    setShown(null)
    if (made.length > links) {
      const score = made.filter((l) => CLEAN.includes(l.how)).length
      setEnd({ score, before: bank.best.cadena ?? 0 })
      // (the best is of eight, so the longer trip keeps none)
      if (links === LENGTH) setBest('cadena', score)
      if (score) points(score)
      played('cadena', Math.min(LENGTH, score))
      setTimeout(() => blip('win'), 500)
      return
    }
    const next = route[made.length]
    setTyping(typedFor(bank, next))
    setOpts(
      choices(
        next,
        made.map((l) => l.w),
        pool,
      ),
    )
  }

  // A word made: coupled on to the train, and said
  const couple = (w: Word, how: How, route = path) => {
    blip('right')
    void say(w.es)
    advance([...chain, { w, how }], route)
  }

  const submit = () => {
    if (!want || end || shown) return
    const word = locked + live.current
    if (word.length < 2) return
    if (word === letters(want.bare)) {
      // Typed from its meaning: as much as a word can say; with letters
      // given away, a little
      if (bank.cards[want.id]) record(want.id, true, hint ? 0.3 : 1, 'decir')
      else offer([want.id])
      setNote({ text: `${want.bare} · ${meaning(want)}`, ok: true })
      couple(want, hint ? 'helped' : 'typed')
      return
    }
    const words = chain.map((l) => l.w)
    const fits = fitting(words, word)
    const w = fits.find((x) => bank.cards[x.id]) ?? fits.at(0)
    if (!w) {
      const used = words.some((x) => letters(x.bare) === word)
      setNote({
        text: used
          ? 'Det ordet er alt med i toget. Prøv et annet.'
          : 'Det ordet kjenner ikke Hola ennå. Prøv et annet.',
      })
      blip('tap')
      return
    }
    // Another word that fits: the chain goes on from it, if it can
    const left = links - k
    const rest = left
      ? extend([...words, w], left, bank, Date.now())
      : [...words, w]
    if (!rest) {
      setNote({
        text: nextOf(w).length
          ? `${w.bare} passer, men toget kan ikke bli langt nok derfra. Prøv et annet.`
          : `${w.bare} passer, men ingen ord begynner på ${link(w.bare)}-. Prøv et annet.`,
      })
      blip('tap')
      return
    }
    // A word of her own that fits, not the one asked for: a lucky find,
    // which says little of how well she knows it
    if (bank.cards[w.id]) record(w.id, true, 0.3, 'decir')
    else offer([w.id])
    setNote({ text: `Det passer også! ${w.bare} · ${meaning(w)}`, ok: true })
    couple(w, hint ? 'helped' : 'typed', rest)
  }

  const pick = (o: Word) => {
    if (!want || end || shown || wrong.includes(o.id)) return
    if (o.id === want.id) {
      // Picked from four: less than typing it
      if (!bank.cards[want.id]) offer([want.id])
      else if (!wrong.length) record(want.id, true, 0.6, 'decir')
      setNote({ text: `${want.bare} · ${meaning(want)}`, ok: true })
      couple(want, wrong.length ? 'helped' : 'picked')
      return
    }
    // The first wrong pick counts against the word asked for
    if (!wrong.length && bank.cards[want.id])
      record(want.id, false, 0.6, 'decir')
    setWrong([...wrong, o.id])
    setNote({
      text: follows(last.bare, o.bare)
        ? `${o.bare} betyr «${meaning(o)}».`
        : `${o.bare} begynner ikke på ${syl}-.`,
    })
    blip('wrong')
  }

  // One more letter of the word, after the syllable
  const more = () => {
    if (!want || shown || end) return
    if (lockedLen >= letters(want.bare).length - 1) return
    setHint(hint + 1)
    setTyped('')
    live.current = ''
    setNote(null)
  }

  // She does not know it: the word is shown and coupled on, and she goes on.
  // Not knowing a word asked for by its meaning counts fully against it.
  const giveUp = () => {
    if (!want || shown || end) return
    if (bank.cards[want.id]) record(want.id, false, 1, 'decir')
    else offer([want.id])
    blip('wrong')
    void say(want.es)
    setNote(null)
    setShown(want)
  }

  const goOn = () => {
    if (!shown) return
    advance([...chain, { w: shown, how: 'shown' }], path)
  }

  const onKey = (key: string) => {
    if (end) return
    if (shown) {
      if (key === 'Enter') goOn()
      return
    }
    if (!typing) return
    if (key === 'Enter') return submit()
    if (key === 'Backspace') {
      live.current = live.current.slice(0, -1)
      setTyped(live.current)
      return
    }
    if (live.current.length + lockedLen >= 14) return
    live.current += key
    setTyped(live.current)
    setNote(null)
  }
  useLetterKeys(onKey, !end)

  return (
    <>
      <Scene chain={chain} links={links} shown={shown} done={!!end} />
      <main className="en-col">
        {end ? (
          <End chain={chain} links={links} end={end} onAgain={onAgain} />
        ) : (
          <>
            <section className="en-panel" aria-live="polite">
              <div className="en-step">
                <span>
                  Vogn {Math.min(k, links)} av {links}
                </span>
                <i aria-hidden="true">
                  {Array.from({ length: links }, (_, i) => chain.at(i + 1)).map(
                    (l, i) => (
                      <b
                        key={i}
                        className={
                          !l ? '' : CLEAN.includes(l.how) ? 'ok' : 'help'
                        }
                      />
                    ),
                  )}
                </i>
              </div>
              <div className="en-from" lang="es">
                <span className="word">
                  {syllables(last.bare).map((s, i, all) => (
                    <Fragment key={i}>
                      {i > 0 && <i>·</i>}
                      <span className={i === all.length - 1 ? 'end' : ''}>
                        {s}
                      </span>
                    </Fragment>
                  ))}
                </span>
                <ArrowRight aria-hidden="true" />
                <span className="link">{syl}…</span>
              </div>
              {shown ? (
                <div className="en-shown">
                  <p>
                    Det var <b lang="es">{shown.bare}</b>
                    <span>{meaning(shown)}</span>
                  </p>
                  <div className="en-acts">
                    <Speak text={shown.es} label={`Hør ${shown.es}`} />
                    <button type="button" className="en-btn" onClick={goOn}>
                      Neste <ArrowRight />
                    </button>
                  </div>
                </div>
              ) : (
                want && (
                  <>
                    <p className="en-clue">
                      <small>
                        {k === 1
                          ? `Hvert ord begynner med siste stavelse i ordet før. Et ord på ${syl}- som betyr`
                          : `Et ord på ${syl}- som betyr`}
                      </small>
                      «{meaning(want)}»
                    </p>
                    {typing ? (
                      <div className="en-answer" aria-label="Svaret ditt">
                        <span className="lock">{locked}</span>
                        <span className="typed">{typed}</span>
                        <span className="caret" />
                      </div>
                    ) : (
                      <div className="en-opts">
                        {opts.map((o, i) => (
                          <button
                            key={o.id}
                            type="button"
                            className={`hue-${HUES[i % 4]} ${wrong.includes(o.id) ? 'no' : ''}`}
                            disabled={wrong.includes(o.id)}
                            onClick={() => pick(o)}
                            lang="es"
                          >
                            {o.bare}
                          </button>
                        ))}
                      </div>
                    )}
                    <p className={`en-note ${note?.ok ? 'ok' : ''}`}>
                      {note?.ok && <Check aria-hidden="true" />}
                      {note?.text ??
                        (typing
                          ? 'Skriv ordet. Aksenter trengs ikke.'
                          : 'Velg ordet som begynner riktig.')}
                    </p>
                    {typing && (
                      <div className="en-acts">
                        <button
                          type="button"
                          className="en-btn ghost"
                          disabled={lockedLen >= letters(want.bare).length - 1}
                          onClick={more}
                        >
                          En bokstav til
                        </button>
                        <button
                          type="button"
                          className="en-link"
                          onClick={giveUp}
                        >
                          Vet ikke
                        </button>
                        <button
                          type="button"
                          className="en-btn"
                          disabled={!typed && lockedLen < 2}
                          onClick={submit}
                        >
                          Svar
                        </button>
                      </div>
                    )}
                  </>
                )
              )}
            </section>
            {typing && !shown && (
              <div className="en-keys" aria-label="Tastatur">
                {KEY_ROWS.map((row, i) => (
                  <div key={i}>
                    {row.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onKey(key)}
                      >
                        {key}
                      </button>
                    ))}
                    {i === 2 && (
                      <button
                        type="button"
                        className="wide"
                        aria-label="Slett"
                        onClick={() => onKey('Backspace')}
                      >
                        <Delete />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  )
}

// --- The train and the country it runs through ---

// Where things are on the carriage's picture (VAGON, and the drawing that
// stands in for it), as shares of its width and height: how much of the
// width a carriage takes in the train, so that the couplings meet; the
// sign the word is written on; and the row of windows, with the space
// between two as a share of a window. And the same for the engine.
const CAR = {
  span: 1,
  sign: { x: 0.08, y: 0.462, w: 0.84, h: 0.24 },
  windows: { x: 0.133, y: 0.32, w: 0.73, h: 0.127, n: 5, gap: 1.12 },
}
const ENGINE = {
  span: 1,
  // Its width beside a carriage's
  size: 1.1,
  // The mouth of its chimney, on the engine as shown, heading left
  chimney: { x: 0.167, y: 0.17 },
}

const share = (n: number) => `${n * 100}%`
const box = (r: { x: number; y: number; w: number; h: number }) => ({
  left: share(r.x),
  top: share(r.y),
  width: share(r.w),
  height: share(r.h),
})

// The word on a carriage's sign: what it took from the word before, and
// what it hands on, in the colours of the two couplings
function Sign({ l, i, prev }: { l: Link; i: number; prev?: Word }) {
  const { bare } = l.w
  const from = prev ? link(prev.bare).length : 0
  const to = Math.max(from, bare.length - (syllables(bare).at(-1) ?? '').length)
  return (
    <span
      className="sign"
      style={{ ...box(CAR.sign), '--n': bare.length } as CSSProperties}
    >
      <span>
        {from > 0 && <b className={`l${(i - 1) % 2}`}>{bare.slice(0, from)}</b>}
        {bare.slice(from, to)}
        <b className={`l${i % 2}`}>{bare.slice(to)}</b>
      </span>
    </span>
  )
}

function Carriage({
  l,
  i,
  prev,
  seen,
}: {
  l: Link
  i: number
  prev?: Word
  // Whether it is in view, and so can be reached with the keyboard
  seen: boolean
}) {
  const lit = l.how === 'start' || CLEAN.includes(l.how)
  const { n, gap, ...row } = CAR.windows
  return (
    <button
      type="button"
      className={`en-car ${i ? 'on' : ''}`}
      tabIndex={seen ? undefined : -1}
      onClick={() => void say(l.w.es)}
      aria-label={`Hør ${l.w.es}`}
      lang="es"
    >
      <span className="pic">
        {PICTURES.has(VAGON) ? (
          <img src={`/${VAGON}.webp`} alt="" />
        ) : (
          <CarriageDrawing />
        )}
        <span
          className={`windows ${lit ? 'lit' : ''}`}
          style={{
            ...box(row),
            columnGap: share(gap / (n + gap * (n - 1))),
          }}
        >
          {Array.from({ length: n }, (_, j) => (
            <i key={j} />
          ))}
        </span>
        <Sign l={l} i={i} prev={prev} />
      </span>
    </button>
  )
}

// The way back and the title over the sky, and the train under it. The
// train is moved so that its last carriage and the place for the next are
// in view; when the trip is over, the view runs along the whole of it to
// the engine, by the sea.
function Scene({
  chain,
  links,
  shown = null,
  done = false,
}: {
  chain: Array<Link>
  links: number
  shown?: Word | null
  done?: boolean
}) {
  const back = useBack('cadena')
  const cars: Array<Link> = shown
    ? [...chain, { w: shown, how: 'shown' }]
    : chain
  const next = !done && !shown && chain.length > 0
  // How far the trip has come, in landscapes: 0 at the start of the first,
  // PAISAJES.length at the end of the last
  const made = Math.max(0, chain.length - 1)
  const way = (made / links) * PAISAJES.length
  const at = Math.min(PAISAJES.length - 1, Math.floor(way))
  return (
    <div
      className={`en-scene ${done ? 'done' : ''}`}
      style={
        {
          '--ratio': PAISAJE.w / PAISAJE.h,
          '--rail': 1 - PAISAJE.rail,
          '--engine': ENGINE.size,
          '--shape': TREN.w / TREN.h,
          '--cars': cars.length + (next ? 1 : 0),
          '--car-span': CAR.span,
          '--engine-span': ENGINE.span,
        } as CSSProperties
      }
    >
      {PAISAJES.map((name, i) => (
        <div
          key={name}
          className={`en-land ${i <= at ? 'here' : ''}`}
          style={
            {
              '--p': Math.min(1, Math.max(0, way - i)),
            } as CSSProperties
          }
          aria-hidden="true"
        >
          {PICTURES.has(name) ? (
            <img src={`/${name}.webp`} alt="" />
          ) : (
            <LandDrawing i={i} />
          )}
        </div>
      ))}
      <header className="en-top">
        <a className="en-round" href={back} aria-label="Tilbake">
          <ArrowLeft />
        </a>
        <h1>
          Palabras encadenadas<small>Ordkjeden</small>
        </h1>
      </header>
      <div className="en-track">
        <div key={cars.length} className={cars.length > 1 ? 'jolt' : ''}>
          <div className="en-engine" aria-hidden="true">
            <span className="pic">
              {PICTURES.has(LOCOMOTORA) ? (
                <img src={`/${LOCOMOTORA}.webp`} alt="" />
              ) : (
                <EngineDrawing />
              )}
              <span
                className="smoke"
                style={{
                  left: share(ENGINE.chimney.x),
                  top: share(ENGINE.chimney.y),
                }}
              >
                <i />
                <i />
                <i />
              </span>
            </span>
          </div>
          {cars.map((l, i) => (
            <Carriage
              key={l.w.id}
              l={l}
              i={i}
              prev={i ? cars[i - 1].w : undefined}
              seen={done ? i < 3 : i >= cars.length - 3}
            />
          ))}
          {next && <span className="en-car empty" />}
        </div>
      </div>
    </div>
  )
}

function End({
  chain,
  links,
  end,
  onAgain,
}: {
  chain: Array<Link>
  links: number
  end: { score: number; before: number }
  onAgain: (links: number) => void
}) {
  const best = Math.max(end.before, end.score)
  return (
    <section className="en-panel en-card">
      <p className="kick">
        {end.score === links ? '¡Cadena perfecta!' : '¡Llegamos al mar!'}
      </p>
      <h2>
        {end.score} av {links} uten hjelp
      </h2>
      <p>
        {links !== LENGTH
          ? `Hele veien fra fjellene til havet, med ${links + 1} vogner.`
          : end.score > end.before && end.before > 0
            ? `Ny rekord! Den forrige var ${end.before}.`
            : end.score >= best && best > 0
              ? 'Din beste kjede hittil.'
              : best > 0
                ? `Din beste kjede: ${best} av ${LENGTH}.`
                : 'Toget kom fram likevel.'}
      </p>
      <div className="en-acts">
        <TodayNext page="cadena" className="en-btn" />
        <button
          type="button"
          className="en-btn ghost"
          onClick={() => onAgain(LENGTH)}
        >
          En kjede til
        </button>
        <button
          type="button"
          className="en-btn ghost"
          onClick={() => onAgain(LONGER)}
        >
          En lengre tur
        </button>
        <a className="en-link" href="#">
          Til forsiden
        </a>
      </div>
      <ol className="en-list">
        {chain.map((l, i) => {
          // The part that came from the word before
          const from = i ? link(chain[i - 1].w.bare).length : 0
          return (
            <li
              key={l.w.id}
              className={
                l.how === 'start' ? '' : CLEAN.includes(l.how) ? 'ok' : 'help'
              }
            >
              <b lang="es">
                {from > 0 && (
                  <span className="from">{l.w.bare.slice(0, from)}</span>
                )}
                {l.w.bare.slice(from)}
              </b>
              <span>
                <Es w={l.w} peek /> · {meaning(l.w)}
              </span>
              <Speak
                text={l.w.es}
                small
                label={`Hør ${l.w.es}`}
                className="en-speak"
              />
            </li>
          )
        })}
      </ol>
    </section>
  )
}

// --- Drawings that stand in for the paintings until they are made ---

// The engine, heading right as in its painting (turned round by the CSS)
function EngineDrawing() {
  return (
    <svg viewBox={`0 0 ${TREN.w} ${TREN.h}`}>
      <path d="M0 318H720V332H0Z" fill="#1f3448" />
      <path d="M24 176H190V318H24Z" fill="#33695f" />
      <path d="M36 176Q106 138 178 176Z" fill="#26313c" />
      <path d="M214 96H372V318H214Z" fill="#3f7f74" />
      <path d="M200 78H386V98H200Z" fill="#26313c" />
      <path d="M246 124H338V196H246Z" fill="#f3e6c8" />
      <path d="M372 168H640A34 66 0 0 1 640 300H372Z" fill="#3f7f74" />
      <path d="M452 168H470V300H452ZM560 168H578V300H560Z" fill="#dda43c" />
      <path d="M584 168V66H632V168ZM570 48H646V70H570Z" fill="#26313c" />
      <path d="M482 168Q482 128 512 128T542 168Z" fill="#dda43c" />
      <path d="M660 318H704L686 366H648Z" fill="#c4532f" />
      <g fill="#c4532f">
        <circle cx="66" cy="362" r="36" />
        <circle cx="150" cy="362" r="36" />
        <circle cx="292" cy="344" r="54" />
        <circle cx="414" cy="344" r="54" />
        <circle cx="528" cy="364" r="34" />
        <circle cx="612" cy="364" r="34" />
      </g>
      <g fill="#f3e6c8">
        <circle cx="66" cy="362" r="10" />
        <circle cx="150" cy="362" r="10" />
        <circle cx="292" cy="344" r="14" />
        <circle cx="414" cy="344" r="14" />
        <circle cx="528" cy="364" r="9" />
        <circle cx="612" cy="364" r="9" />
      </g>
    </svg>
  )
}

function CarriageDrawing() {
  const wheels = [118, 206, 514, 602]
  return (
    <svg viewBox={`0 0 ${TREN.w} ${TREN.h}`}>
      <path d="M0 318H720V332H0Z" fill="#1f3448" />
      <path d="M20 60H700V318H20Z" fill="#c4532f" />
      <path d="M8 62Q30 20 110 20H610Q690 20 712 62Z" fill="#33485c" />
      <path d="M60 150H660V300H60Z" fill="#f6ecd2" />
      {wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="364" r="36" fill="#26313c" />
          <circle cx={x} cy="364" r="11" fill="#dda43c" />
        </g>
      ))}
    </svg>
  )
}

// The three landscapes, each a few flat shapes from the back to the front
const LANDS: Array<Array<[string, string]>> = [
  [
    ['#b9cfcd', 'M0 0H2000V900H0Z'],
    ['#e9dfc6', 'M0 430H2000V900H0Z'],
    [
      '#8d9db5',
      'M0 560 240 300 420 460 700 210 980 480 1220 280 1500 500 1740 260 2000 440V900H0Z',
    ],
    [
      '#f3ecda',
      'M700 210 612 290 664 316 706 290 752 330 800 304ZM1740 260 1668 326 1716 346 1756 322 1806 350 1826 318Z',
    ],
    [
      '#5f7f93',
      'M0 640 320 500 620 620 960 470 1300 640 1640 500 2000 620V900H0Z',
    ],
    ['#2f5a55', 'M0 720Q400 600 860 700T1600 680 2000 700V900H0Z'],
  ],
  [
    ['#c9d9cf', 'M0 0H2000V900H0Z'],
    ['#efe3c2', 'M0 380H2000V900H0Z'],
    ['#b9b48c', 'M0 580Q360 480 800 560T1500 530 2000 570V900H0Z'],
    [
      '#f8f1df',
      'M560 540V420H620V540ZM900 550V424H960V550ZM1260 540V420H1320V540Z',
    ],
    [
      '#33485c',
      'M552 422 590 380 628 422ZM892 426 930 384 968 426ZM1252 422 1290 380 1328 422Z',
    ],
    ['#dcae52', 'M0 640Q500 560 1000 620T2000 610V900H0Z'],
    ['#c98f3f', 'M0 710Q600 660 1200 700T2000 690V900H0Z'],
  ],
  [
    ['#e9a77c', 'M0 0H2000V900H0Z'],
    ['#f0c98a', 'M0 330H2000V900H0Z'],
    ['#2f6f78', 'M0 520H2000V900H0Z'],
    ['#f6dfae', 'M900 520A110 110 0 0 1 1120 520Z'],
    ['#f6ecd2', 'M620 560 690 430V560ZM1420 590 1500 440V590Z'],
    [
      '#5d7d86',
      'M0 540 180 460 420 520 560 540ZM1560 540 1800 440 2000 500V540Z',
    ],
    ['#e3c68e', 'M0 640Q340 600 760 680T1500 670 2000 630V900H0Z'],
    ['#3f6f4c', 'M0 730Q500 670 1000 740T2000 710V900H0Z'],
  ],
]

function LandDrawing({ i }: { i: number }) {
  const y = PAISAJE.h * PAISAJE.rail
  return (
    <svg viewBox={`0 0 ${PAISAJE.w} ${PAISAJE.h}`}>
      {LANDS[i].map(([fill, d], j) => (
        <path key={j} d={d} fill={fill} />
      ))}
      <path d={`M0 ${y}H${PAISAJE.w}V${PAISAJE.h}H0Z`} fill="#c99a58" />
      <path d={`M0 ${y}H${PAISAJE.w}v10H0Z`} fill="#26313c" />
    </svg>
  )
}
