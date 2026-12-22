import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Delete, Lightbulb, Shuffle } from 'lucide-react'
import { IMPRENTA, wide } from '../data/fondos'
import { PICTURES } from '../data/pictures'
import {
  MOST,
  ROUNDS,
  SIZE,
  askOf,
  canAsk,
  glossOf,
  lines,
  longest,
  lookup,
  metForms,
  nextLetter,
  roomFor,
  target,
} from '../lib/letras'
import { shuffle } from '../lib/choices'
import { blip } from '../lib/sound'
import { say } from '../lib/speech'
import { useStore } from '../lib/store'
import { TodayNext, useBack } from '../daily'
import { useFont, useLetterKeys } from '../ui'
import type { CSSProperties } from 'react'
import type { Ask, Form } from '../lib/letras'
import './letras.css'

// Letras, after the round of letters in «Cifras y letras» on Spanish TV:
// nine letters drawn one at a time as the player asks for a vowel or a
// consonant, and the words she can set from them, each letter used once, up
// to five on a round's sheet, so that long ones are worth looking for. No
// clock. Who is stuck gets the meaning of a word there is to find. Three
// rounds; the score is the letters of her words, and all of them make a
// poster at the end. In a letterpress print shop: wooden type in a composing
// stick, printed in black and red on cream paper.

const FONTS =
  'https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Bitter:ital,wght@0,400;0,500;0,700;1,400;1,500&display=swap'

interface Round {
  target: Form
  blocks: Array<string>
  // Her words, in the order she set them
  words: Array<Form>
  // The longest words of hers in the letters
  best: Array<Form>
}

const lettersOf = (words: Array<Form>) =>
  words.reduce((s, f) => s + f.key.length, 0)

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

const ASK_NAME: Record<Ask, string> = { v: 'Vokal', c: 'Konsonant' }

// Under each button: how many she has, and how many she may have
function askNote(a: Ask, n: number): string {
  const least = SIZE - MOST[a === 'v' ? 'c' : 'v']
  if (n < least) return `${n} av minst ${least}`
  if (n < MOST[a]) return `${n} · høyst ${MOST[a]}`
  return a === 'v' ? 'nok vokaler' : 'nok konsonanter'
}

export default function Letras() {
  useFont(FONTS)
  const back = useBack('letras')
  const [game, setGame] = useState(0)
  return (
    <div className={`lt ${PICTURES.has(IMPRENTA) ? 'painted' : ''}`}>
      {PICTURES.has(IMPRENTA) && (
        <picture className="lt-shop" aria-hidden="true">
          <source
            media="(min-width: 700px)"
            srcSet={`/${wide(IMPRENTA)}.webp`}
          />
          <img src={`/${IMPRENTA}.webp`} alt="" />
        </picture>
      )}
      <Case />
      <div className="lt-col">
        <Game key={game} back={back} onAgain={() => setGame((g) => g + 1)} />
      </div>
    </div>
  )
}

function Top({
  back,
  round,
  score,
}: {
  back: string
  round?: number
  score?: number
}) {
  return (
    <header className="lt-top">
      <a className="lt-round" href={back} aria-label="Tilbake">
        <ArrowLeft />
      </a>
      <h1>
        Letras<small>Bokstavene</small>
      </h1>
      {round !== undefined && (
        <div className="lt-score">
          <span className="pips" aria-label={`Runde ${round} av ${ROUNDS}`}>
            {range(ROUNDS).map((i) => (
              <i key={i} className={i < round ? 'on' : ''} />
            ))}
          </span>
          <b>{score ?? 0}</b>
          <span>bokstaver</span>
        </div>
      )}
    </header>
  )
}

function Game({ back, onAgain }: { back: string; onAgain: () => void }) {
  const { bank, record, offer, points, setBest, played } = useStore()
  const [done, setDone] = useState<Array<Round>>([])
  const [goal, setGoal] = useState<Form>(() => target(bank, Date.now()))
  const [blocks, setBlocks] = useState<Array<string>>([])
  // The blocks in the stick, in the order they stand there
  const [order, setOrder] = useState<Array<number>>(() => range(SIZE))
  // The blocks set in her word, in order
  const [word, setWord] = useState<Array<number>>([])
  // The word as of the last key, since keys can come faster than the page
  // is drawn again
  const liveWord = useRef<Array<number>>([])
  const putWord = (next: Array<number>) => {
    liveWord.current = next
    setWord(next)
  }
  // The round's words so far, and as of the last key
  const [sheet, setSheet] = useState<Array<Form>>([])
  const liveSheet = useRef<Array<Form>>([])
  const putSheet = (next: Array<Form>) => {
    liveSheet.current = next
    setSheet(next)
  }
  // The word whose meaning she was given
  const [tip, setTip] = useState<Form | null>(null)
  const [note, setNote] = useState('')
  const [shake, setShake] = useState(0)
  const [shown, setShown] = useState<Round | null>(null)
  const [end, setEnd] = useState<{ score: number; before: number } | null>(null)
  // The letters drawn as of the last ask, since asks can come faster than
  // the page is drawn again
  const live = useRef<Array<string>>([])

  const drawing = blocks.length < SIZE
  // (a word made counts as soon as it is printed)
  const score =
    done.reduce((s, r) => s + lettersOf(r.words), 0) + lettersOf(sheet)
  const room = drawing ? 0 : roomFor(blocks, metForms(bank))
  const tally = (cs: Array<string>, a: Ask) =>
    cs.filter((c) => askOf(c) === a).length

  const ask = (a: Ask) => {
    const cur = live.current
    if (shown || end || !canAsk(cur, a)) return
    // Longer words of hers to give letters for, but not those shown in
    // the rounds before, so that each round has words of its own
    const seen = new Set(
      done.flatMap((r) => [r.target.key, ...r.best.map((f) => f.key)]),
    )
    const pool = metForms(bank)
      .map((f) => f.key)
      .filter((k) => !seen.has(k))
    const next = [...cur, nextLetter(cur, a, goal.key, pool)]
    live.current = next
    setBlocks(next)
    blip('tap')
  }

  // A block set in the word, or taken out of it again
  const toggle = (i: number) => {
    if (drawing || shown || end) return
    setNote('')
    const cur = liveWord.current
    if (cur.includes(i)) putWord(cur.filter((j) => j !== i))
    else {
      putWord([...cur, i])
      blip('tap')
    }
  }

  // A letter typed: the first block with it not yet in the word
  const type = (ch: string) => {
    const i = order.find(
      (j) => blocks[j] === ch && !liveWord.current.includes(j),
    )
    if (i !== undefined) toggle(i)
  }

  const finish = (words: Array<Form>) => {
    setShown({
      target: goal,
      blocks,
      words,
      best: longest(blocks, metForms(bank)),
    })
    setNote('')
    setTip(null)
    putWord([])
  }

  // The longest word of hers not yet found, for its meaning; asked for
  // again, another
  const help = () => {
    const left = longest(blocks, metForms(bank), 30).filter(
      (f) => !sheet.some((x) => x.w.id === f.w.id),
    )
    const at = left.findIndex((f) => f.key === tip?.key)
    setTip(left.at((at + 1) % Math.max(1, left.length)) ?? null)
    setNote('')
    blip('tap')
  }

  const check = () => {
    const cur = liveWord.current
    if (drawing || shown || end || cur.length < 2) return
    const key = cur.map((i) => blocks[i]).join('')
    const form = lookup(key, bank).at(0)
    if (!form) {
      // Kindly, and nothing lost: another word can be tried
      setNote('Det ordet kjenner ikke Hola ennå. Prøv et annet.')
      setShake((n) => n + 1)
      return
    }
    const had = liveSheet.current
    if (had.some((f) => f.w.id === form.w.id)) {
      setNote(`«${form.w.bare}» står alt på arket.`)
      setShake((n) => n + 1)
      return
    }
    // Her word, set from letters she was given: saying it, as when picking
    // the Spanish from a few, since the letters were there to choose from
    if (bank.cards[form.w.id]) record(form.w.id, true, 0.6, 'decir')
    else offer([form.w.id])
    const words = [...had, form]
    putSheet(words)
    putWord([])
    setNote('')
    if (tip?.w.id === form.w.id) setTip(null)
    blip('right')
    void say(form.say)
    // A full sheet goes to print
    if (words.length >= room) finish(words)
  }

  const next = () => {
    if (!shown) return
    const all = [...done, shown]
    setDone(all)
    setShown(null)
    putWord([])
    putSheet([])
    setOrder(range(SIZE))
    setNote('')
    live.current = []
    setBlocks([])
    if (all.length < ROUNDS) {
      setGoal(
        target(
          bank,
          Date.now(),
          Math.random,
          all.map((r) => r.target.w.id),
        ),
      )
      return
    }
    const total = all.reduce((s, r) => s + lettersOf(r.words), 0)
    setEnd({ score: total, before: bank.best.letras ?? 0 })
    setBest('letras', total)
    if (total) points(total)
    played('letras', total)
    setTimeout(() => blip('win'), 300)
  }

  const onKey = (k: string) => {
    if (end) return
    if (shown) {
      if (k === 'Enter') next()
      return
    }
    if (drawing) {
      // V for a vowel, K for a consonant
      if (k === 'V') ask('v')
      else if (k === 'K') ask('c')
      return
    }
    if (k === 'Enter') check()
    else if (k === 'Backspace') putWord(liveWord.current.slice(0, -1))
    else type(k)
  }
  useLetterKeys(onKey, !end)

  if (end)
    return (
      <>
        <Top back={back} round={ROUNDS} score={end.score} />
        <End rounds={done} end={end} onAgain={onAgain} />
      </>
    )

  const round = done.length + 1
  const set = word.map((i) => blocks[i])
  const v = tally(blocks, 'v')
  const c = tally(blocks, 'c')

  return (
    <>
      <Top back={back} round={round} score={score} />

      <section
        className={`lt-sheet ${shown ? 'printed' : ''}`}
        aria-live="polite"
      >
        <span className="lt-sun" aria-hidden="true" />
        {shown ? (
          <Printed r={shown} round={round} />
        ) : drawing ? (
          <div className="lt-ask-head">
            <p className="kick">Runde {round}</p>
            <h2 lang="es">
              <span className="red">¿Vocal</span> o consonante?
            </h2>
            <p className="sub">
              Be om ni bokstaver, minst tre vokaler og fire konsonanter. Så
              setter du de lengste ordene du kan av dem.
            </p>
            <p className="lt-hint">Tastene V og K virker også.</p>
          </div>
        ) : (
          <div className="lt-set">
            <p className="kick">
              {room > 1 ? `Ord ${sheet.length + 1} av ${room}` : 'Ditt ord'}
            </p>
            <div
              key={shake}
              className={`lt-line ${set.length ? '' : 'empty'} ${shake ? 'shake' : ''}`}
              style={{ '--n': Math.max(set.length, 6) } as CSSProperties}
            >
              {set.length ? (
                set.map((ch, k) => (
                  <button
                    key={`${word[k]}`}
                    type="button"
                    className={askOf(ch) === 'v' ? 'red' : ''}
                    aria-label={`Ta ut ${ch}`}
                    onClick={() => toggle(word[k])}
                  >
                    {ch}
                  </button>
                ))
              ) : (
                <span>Trykk på bokstavene for å sette et ord</span>
              )}
            </div>
            <p className={`lt-note ${note ? 'no' : ''}`}>
              {note ||
                (tip ? (
                  <>
                    Finn et ord på {tip.key.length} bokstaver:{' '}
                    <b>{glossOf(tip)}</b>
                  </>
                ) : set.length === 1 ? (
                  'Minst to bokstaver.'
                ) : (
                  'Ordene i Hola teller, også i flertall.'
                ))}
            </p>
          </div>
        )}
      </section>

      <div className="lt-stick" role="group" aria-label="Bokstavene">
        {order.map((i) => {
          const ch = blocks.at(i)
          if (!ch) return <span key={i} className="lt-slot" />
          const used = word.includes(i)
          return (
            <button
              key={i}
              type="button"
              className={`lt-block ${/[MW]/.test(ch) ? 'broad' : ''} ${askOf(ch) === 'v' ? 'red' : ''} ${used ? 'used' : ''}`}
              aria-label={used ? `${ch}, satt` : ch}
              aria-pressed={used}
              disabled={drawing || !!shown}
              onClick={() => toggle(i)}
            >
              {ch}
            </button>
          )
        })}
      </div>

      {shown ? (
        <Best r={shown} last={round >= ROUNDS} onNext={next} />
      ) : drawing ? (
        <div className="lt-asks">
          {(['v', 'c'] as const).map((a) => (
            <button
              key={a}
              type="button"
              className={`lt-ask ${a === 'v' ? 'red' : ''}`}
              disabled={!canAsk(blocks, a)}
              onClick={() => ask(a)}
            >
              {ASK_NAME[a]}
              <small>{askNote(a, a === 'v' ? v : c)}</small>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="lt-acts">
            <button
              type="button"
              className="lt-btn"
              disabled={word.length < 2}
              onClick={check}
            >
              Sett ordet
            </button>
            <button
              type="button"
              className="lt-tool"
              aria-label="Ta ut den siste"
              disabled={!word.length}
              onClick={() => putWord(liveWord.current.slice(0, -1))}
            >
              <Delete />
            </button>
            <button
              type="button"
              className="lt-tool"
              aria-label="Bland bokstavene"
              onClick={() => {
                setOrder(shuffle(order))
                blip('tap')
              }}
            >
              <Shuffle />
            </button>
            <button
              type="button"
              className="lt-tool"
              aria-label="Et hint"
              onClick={help}
            >
              <Lightbulb />
            </button>
          </div>
          <Sheet words={sheet} room={room} />
          <p className="lt-done">
            <button
              type="button"
              className="lt-link"
              onClick={() => finish(sheet)}
            >
              {sheet.length
                ? 'Trykk arket som det er'
                : 'Vis de lengste ordene'}
            </button>
          </p>
        </>
      )}
    </>
  )
}

// The round's sheet as it fills: her words with their meanings, and the
// lines still empty
function Sheet({ words, room }: { words: Array<Form>; room: number }) {
  return (
    <ol className="lt-lines" aria-label="Ordene på arket">
      {range(room).map((i) => {
        const f = words.at(i)
        return (
          <li key={i} className={f ? 'on' : ''}>
            {f && <Said f={f} />}
          </li>
        )
      })}
    </ol>
  )
}

function Said({ f }: { f: Form }) {
  return (
    <button
      type="button"
      className="lt-say"
      onClick={() => void say(f.say)}
      aria-label={`Hør ${f.say}`}
    >
      <b lang="es">{f.es}</b>
      <span>{glossOf(f)}</span>
    </button>
  )
}

// Her words as a poster of wooden type: each line as wide as the sheet, so
// short words stand large, in ink, terracotta and blue, some cut out of a
// block of colour
const STYLES = ['ink', 'red', 'block-blue', 'ink', 'block-red', 'blue'] as const

function Poster({ words, broad }: { words: Array<Form>; broad?: number }) {
  let y = 0
  const rows = lines(words, broad).map((line, i) => {
    const text = line.map((f) => f.es.toUpperCase()).join(' ')
    // (a letter of Alfa Slab One is about 0.74 of its size wide, and its
    // capitals about 0.72 high)
    const size = Math.min(34, 96 / (Math.max(3, text.length) * 0.74))
    const style = STYLES[i % STYLES.length]
    const high = size * 0.72 + (style.startsWith('block') ? 5 : 3)
    const top = y
    y += high + 1.5
    return { text, size, style, top, high }
  })
  return (
    <svg
      className="lt-poster"
      viewBox={`0 0 100 ${Math.max(10, y)}`}
      role="img"
      aria-label={words.map((f) => f.es).join(', ')}
    >
      {rows.map((l, i) => (
        <g
          key={i}
          className={l.style}
          style={{ animationDelay: `${i * 110}ms` }}
        >
          {l.style.startsWith('block') && (
            <rect y={l.top} width="100" height={l.high} />
          )}
          <text
            x="50"
            y={l.top + l.high / 2 + l.size * 0.36}
            textAnchor="middle"
            fontSize={l.size}
            textLength={l.text.length > 3 ? 94 : undefined}
            lengthAdjust="spacingAndGlyphs"
          >
            {l.text}
          </text>
        </g>
      ))}
    </svg>
  )
}

// The round's sheet, printed
function Printed({ r, round }: { r: Round; round: number }) {
  return (
    <div className="lt-print">
      <p className="kick">
        Runde {round}
        {r.words.length ? ` · ${lettersOf(r.words)} bokstaver` : ''}
      </p>
      {r.words.length ? (
        <Poster words={r.words} />
      ) : (
        <h2 className="lt-none">Ikke noe ord denne gangen</h2>
      )}
    </div>
  )
}

// The longest words of hers in the letters, each said on a tap
function Best({
  r,
  last,
  onNext,
}: {
  r: Round
  last: boolean
  onNext: () => void
}) {
  const mine = r.words.map((f) => f.key)
  return (
    <section className="lt-proof">
      <h3>
        {r.best.length > 1 ? 'De lengste ordene' : 'Det lengste ordet'}{' '}
        <span>av ordene dine</span>
      </h3>
      <ul>
        {r.best.map((f) => (
          <li key={f.key}>
            <Said f={f} />
            <em>
              {mine.includes(f.key) ? 'ditt ord · ' : ''}
              {f.key.length}
            </em>
          </li>
        ))}
      </ul>
      <div className="lt-acts">
        <button type="button" className="lt-btn" onClick={onNext}>
          {last ? 'Se hvordan det gikk' : 'Neste runde'} <ArrowRight />
        </button>
      </div>
    </section>
  )
}

function End({
  rounds,
  end,
  onAgain,
}: {
  rounds: Array<Round>
  end: { score: number; before: number }
  onAgain: () => void
}) {
  const best = Math.max(end.before, end.score)
  const words = rounds.flatMap((r) => r.words)
  return (
    <section className="lt-sheet lt-end">
      <span className="lt-sun" aria-hidden="true" />
      <p className="kick">Fin de la partida</p>
      <h2>
        {end.score} {end.score === 1 ? 'bokstav' : 'bokstaver'}
      </h2>
      <p className="sub">
        {end.score > end.before && end.before > 0
          ? `Ny rekord! Den forrige var ${end.before}.`
          : end.score >= best
            ? 'Din beste hittil.'
            : `Din beste: ${best}.`}
      </p>
      {words.length > 0 && (
        <>
          <Poster words={words} broad={13} />
          <ul>
            {words.map((f) => (
              <li key={f.key}>
                <Said f={f} />
                <em>{f.key.length}</em>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="lt-acts">
        <TodayNext page="letras" className="lt-btn" />
        <button type="button" className="lt-btn ghost" onClick={onAgain}>
          Tre runder til
        </button>
        <a className="lt-link" href="#">
          Til forsiden
        </a>
      </div>
    </section>
  )
}

// A hash of a compartment, so that the sorts lie about as they would
const scatter = (i: number) => {
  let h = Math.imul(i + 1, 0x9e3779b1)
  h ^= h >>> 15
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  return h >>> 0
}

// The type case along the top of the page: its compartments, some with
// type in them
function Case() {
  const TYPE = 'ABCDEFGHIJLMNÑOPQRSTUVXYZ'
  return (
    <div className="lt-case" aria-hidden="true">
      {range(48).map((i) => {
        const h = scatter(i)
        const n = h % 5
        return (
          <span key={i} className={`fill${n}`}>
            {n > 1 && <i>{TYPE.charAt((h >>> 8) % TYPE.length)}</i>}
            {n > 3 && <i>{TYPE.charAt((h >>> 16) % TYPE.length)}</i>}
          </span>
        )
      })}
    </div>
  )
}
