import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChartColumn, Delete, Lightbulb, X } from 'lucide-react'
import { FIESTA, NOCHE, wide } from '../data/fondos'
import { PICTURES } from '../data/pictures'
import { WORD, gloss, meaning } from '../data/words'
import { dayKey } from '../lib/bank'
import { blip } from '../lib/sound'
import { say } from '../lib/speech'
import { useStore } from '../lib/store'
import {
  KNOWN_GUESS,
  LENGTH,
  TRIES,
  daily,
  keyMarks,
  marks,
  practice,
} from '../lib/wordle'
import { letters } from '../lib/spanish'
import { TodayNext, useBack } from '../daily'
import { Es, KEY_ROWS, Speak, useFont, useLetterKeys } from '../ui'
import type { Word } from '../data/words'
import type { Mark } from '../lib/wordle'
import './palabra.css'

// La palabra: the day's word in six guesses, as a travel poster of a night
// by the sea, like its tile. Green is a letter in its place, mustard a
// letter in the word elsewhere, slate a letter not in it. The day's word is
// one of the words met, once there are enough of them; after it, more
// words can be played for practice.
//
// Behind it a fishing village sleeps by its harbour. Each letter that finds
// its place lights a fifth of its lanterns and windows, and the word found
// is its fiesta, with fireworks. Who is stuck after a few guesses may ask
// what the word means.

const FONTS =
  'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600;700&display=swap'

// The day's word and the guesses so far, kept so a reload goes on where it
// was: the word is fixed for the day once it is first shown
const KEY = 'hola:palabra:v1'

interface Saved {
  day: string
  id: string
  guesses: Array<string>
  // The meaning was asked for
  hint?: boolean
}

function loadSaved(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
  } catch {
    return null
  }
}

function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // the round is not kept, no more
  }
}

// The guesses used before the meaning may be asked for
const HINT_AFTER = 3

export default function Palabra() {
  useFont(FONTS)
  const { bank } = useStore()
  const back = useBack('palabra')
  const day = dayKey(Date.now())
  // The day's word: the one saved for today, or a new one
  const [today] = useState<Saved>(() => {
    const s = loadSaved()
    if (s?.day === day && WORD[s.id]) return s
    const fresh = { day, id: daily(bank, Date.now()).id, guesses: [] }
    save(fresh)
    return fresh
  })
  const [round, setRound] = useState<{ w: Word; daily: boolean; n: number }>(
    () => ({
      w: WORD[today.id] as Word,
      daily: true,
      n: 0,
    }),
  )
  const [stats, setStats] = useState(false)
  // How much of the village is lit, 0 to 1, and whether it is its fiesta
  const [light, setLight] = useState(0)
  const met = Object.keys(bank.cards).length

  return (
    <div className="g5">
      <Village light={light} />
      <div className="g5-col">
        <header className="g5-top">
          <a className="g5-round" href={back} aria-label="Tilbake">
            <ArrowLeft />
          </a>
          <h1>
            La palabra
            <small>
              {round.daily
                ? `${met >= 12 ? 'Fra dine ord' : 'Fra ordlista'} · ${new Date().toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })}`
                : 'Øving · et ord til'}
            </small>
          </h1>
          <button
            type="button"
            className="g5-round"
            aria-label="Statistikk"
            aria-pressed={stats}
            onClick={() => setStats(!stats)}
          >
            {stats ? <X /> : <ChartColumn />}
          </button>
        </header>
        {stats ? (
          <Stats />
        ) : (
          <Board
            key={`${round.w.id} ${round.n}`}
            w={round.w}
            daily={round.daily}
            start={round.daily ? today.guesses : []}
            asked={round.daily && !!today.hint}
            onLight={setLight}
            onAgain={() =>
              setRound((r) => ({
                w: practice(bank, Date.now()),
                daily: false,
                n: r.n + 1,
              }))
            }
          />
        )}
      </div>
    </div>
  )
}

// The village asleep, and over it the same village lit for its fiesta, as
// far as the word is found; with fireworks once it is
const PAINTED = [NOCHE, FIESTA].every(
  (n) => PICTURES.has(n) && PICTURES.has(wide(n)),
)

function Village({ light }: { light: number }) {
  if (!PAINTED)
    return (
      <div className="g5-sky" aria-hidden="true">
        <i className="moon" />
        <i className="star s1" />
        <i className="star s2" />
        <i className="star s3" />
        <i className="star s4" />
        <i className="star s5" />
        <i className="land" />
        <i className="sea" />
        {light >= 1 && <Fireworks />}
      </div>
    )
  return (
    <div className="g5-village" aria-hidden="true">
      {[NOCHE, FIESTA].map((n) => (
        <picture key={n} style={n === FIESTA ? { opacity: light } : undefined}>
          <source media="(min-width: 700px)" srcSet={`/${wide(n)}.webp`} />
          <img src={`/${n}.webp`} alt="" />
        </picture>
      ))}
      {light >= 1 && <Fireworks />}
    </div>
  )
}

// Flat bursts of rays over the village, one after another
const BURSTS = [
  [18, 16, 0, 'coral'],
  [80, 11, 0.7, 'gold'],
  [50, 6, 1.4, 'cream'],
  [12, 34, 2, 'gold'],
  [88, 30, 2.6, 'coral'],
] as const

function Fireworks() {
  return (
    <div className="g5-fire">
      {BURSTS.map(([x, y, wait, color], i) => (
        <svg
          key={i}
          viewBox="-50 -50 100 100"
          className={color}
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${wait}s` }}
        >
          {Array.from({ length: 14 }, (_, k) => (
            <path
              key={k}
              d={k % 2 ? 'M0 -14 0 -46' : 'M0 -12 0 -34'}
              pathLength="1"
              transform={`rotate(${(360 / 14) * k})`}
              style={{ animationDelay: `${wait}s` }}
            />
          ))}
        </svg>
      ))}
    </div>
  )
}

function Board({
  w,
  daily: isDaily,
  start,
  asked,
  onLight,
  onAgain,
}: {
  w: Word
  daily: boolean
  start: Array<string>
  // The meaning was asked for before a reload
  asked: boolean
  onLight: (light: number) => void
  onAgain: () => void
}) {
  const { bank, setPalabra, played, points, offer, record } = useStore()
  const answer = letters(w.bare)
  const day = dayKey(Date.now())
  const [guesses, setGuesses] = useState<Array<string>>(start)
  const [typed, setTyped] = useState('')
  const [shake, setShake] = useState(false)
  const [toast, setToast] = useState('')
  const [fresh, setFresh] = useState(-1)
  const won = guesses.includes(answer)
  const over = won || guesses.length >= TRIES
  const [hint, setHint] = useState(asked)
  // The letters found in their place, each lighting a part of the village
  const found = [...answer].filter((c, i) =>
    guesses.some((g) => g[i] === c),
  ).length
  useEffect(() => {
    // (once the row has turned)
    const t = setTimeout(
      () => onLight(won ? 1 : (found / LENGTH) * 0.85),
      fresh < 0 ? 0 : LENGTH * 140,
    )
    return () => clearTimeout(t)
  }, [found, won, fresh, onLight])
  // A round taken up again that was already over
  const [ended, setEnded] = useState(over)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 1600)
    return () => clearTimeout(t)
  }, [toast])

  // The end of a round: the word goes to the bank, the day's to the
  // record of days
  useEffect(() => {
    if (!over || ended) return
    setEnded(true)
    // After the last row has turned
    setTimeout(
      () => {
        blip(won ? 'win' : 'wrong')
        void say(w.es)
      },
      LENGTH * 140 + 200,
    )
    if (!bank.cards[w.id]) offer([w.id])
    else if (won) record(w.id, true, hint ? 0.15 : 0.3, 'decir')
    if (isDaily) {
      setPalabra(day, won ? guesses.length : 0)
      played('palabra', won ? 1 : 0)
      if (won) points(TRIES + 1 - guesses.length)
    }
  }, [
    over,
    ended,
    won,
    w,
    isDaily,
    day,
    hint,
    guesses.length,
    bank.cards,
    offer,
    record,
    setPalabra,
    played,
    points,
  ])

  // What is typed and guessed as of the last key, since keys can come
  // faster than the page is drawn again (only onKey changes them)
  const live = useRef({ typed: '', guesses: start })

  const onKey = (k: string) => {
    const cur = live.current
    if (cur.guesses.includes(answer) || cur.guesses.length >= TRIES) return
    const type = (t: string) => {
      live.current = { ...live.current, typed: t }
      setTyped(t)
    }
    if (k === 'Backspace') return type(cur.typed.slice(0, -1))
    if (k === 'Enter') {
      if (cur.typed.length < LENGTH) {
        setShake(true)
        setTimeout(() => setShake(false), 400)
        setToast('For få bokstaver')
        return
      }
      const next = [...cur.guesses, cur.typed]
      live.current = { typed: '', guesses: next }
      setGuesses(next)
      setFresh(next.length - 1)
      setTyped('')
      if (isDaily) save({ day, id: w.id, guesses: next, hint })
      if (cur.typed !== answer) blip('tap')
      return
    }
    if (cur.typed.length < LENGTH) type(cur.typed + k)
  }
  useLetterKeys(onKey, !over)

  const askMeaning = () => {
    setHint(true)
    blip('tap')
    if (isDaily) save({ day, id: w.id, guesses, hint: true })
  }

  const keys = keyMarks(guesses, answer)
  const seen = guesses.flatMap((g) => {
    const x = KNOWN_GUESS[g]
    return x ? [x] : []
  })

  return (
    <>
      <div
        className="g5-rows"
        role="img"
        aria-label={`${guesses.length} forsøk av ${TRIES}`}
      >
        {Array.from({ length: TRIES }, (_, r) => {
          const g = guesses.at(r)
          const m: Array<Mark> | null = g ? marks(g, answer) : null
          const now = r === guesses.length && !over
          const row = g ?? (now ? typed : '')
          return (
            <div
              key={r}
              className={`g5-row ${now && shake ? 'shake' : ''} ${r === fresh ? 'reveal' : ''}`}
            >
              {Array.from({ length: LENGTH }, (_c, i) => {
                const c = row.at(i)
                const cls = m ? m[i] : c ? 'p' : 'e'
                const cur = now && i === typed.length
                return (
                  <b
                    key={i}
                    className={`${cls} ${cur ? 'cur' : ''}`}
                    style={
                      r === fresh
                        ? { animationDelay: `${i * 140}ms` }
                        : undefined
                    }
                  >
                    {c}
                  </b>
                )
              })}
            </div>
          )
        })}
      </div>

      {toast && <div className="g5-toast">{toast}</div>}

      {over && ended ? (
        <div
          className="g5-result"
          style={{ animationDelay: `${LENGTH * 140}ms` }}
        >
          <p className="kick">{won ? '¡Lo tienes!' : 'Ordet var'}</p>
          <div className="word">
            <b lang="es">
              <Es w={w} peek />
            </b>
            <Speak text={w.es} small className="g5-speak" />
          </div>
          <p className="mean">{gloss(w)}</p>
          <p className="note">
            {won ? `På ${guesses.length} forsøk.` : 'Seks forsøk brukt.'}{' '}
            {isDaily ? 'Et nytt ord kommer i morgen.' : ''}
          </p>
          <div className="acts">
            <TodayNext page="palabra" className="g5-btn" />
            <button type="button" className="g5-btn ghost" onClick={onAgain}>
              Øv med et ord til
            </button>
            <a className="g5-link" href="#">
              Til forsiden
            </a>
          </div>
        </div>
      ) : (
        <>
          {guesses.length < 2 && (
            <div className="g5-legend">
              <span>
                <i style={{ background: 'var(--green)' }} />
                riktig plass
              </span>
              <span>
                <i style={{ background: 'var(--gold)' }} />i ordet
              </span>
              <span>
                <i style={{ background: 'var(--slate)' }} />
                ikke med
              </span>
            </div>
          )}
          {hint ? (
            <p className="g5-hint">
              Ordet betyr <b>{meaning(w)}</b>
            </p>
          ) : (
            guesses.length >= HINT_AFTER && (
              <button type="button" className="g5-ask" onClick={askMeaning}>
                <Lightbulb /> Hva betyr ordet?
              </button>
            )
          )}
          {seen.length > 0 && (
            <div className="g5-seen">
              {seen.map((x) => (
                <span key={x.id}>
                  <b>{x.bare}</b>
                  {gloss(x)}
                </span>
              ))}
            </div>
          )}
        </>
      )}

      {/* (gone once the word is found, so that the village is seen) */}
      <div className="g5-keys" aria-label="Tastatur" hidden={over && ended}>
        {KEY_ROWS.map((row, i) => (
          <div key={i}>
            {i === 2 && (
              <button
                type="button"
                className="wide"
                onClick={() => onKey('Enter')}
              >
                SEND
              </button>
            )}
            {row.map((k) => (
              <button
                key={k}
                type="button"
                className={keys[k] ?? ''}
                onClick={() => onKey(k)}
              >
                {k}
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
    </>
  )
}

// The days played: how many, how many solved, and in how many guesses
function Stats() {
  const { bank } = useStore()
  const days = Object.values(bank.palabra).filter((n) => n !== undefined)
  const solved = days.filter((n) => n > 0)
  const by = Array.from(
    { length: TRIES },
    (_, i) => solved.filter((n) => n === i + 1).length,
  )
  const most = Math.max(1, ...by)
  return (
    <div className="g5-stats">
      <div className="nums">
        <div>
          <b>{days.length}</b>dager spilt
        </div>
        <div>
          <b>
            {days.length ? Math.round((solved.length / days.length) * 100) : 0}
          </b>
          % løst
        </div>
      </div>
      <h2>Antall forsøk</h2>
      <ol>
        {by.map((n, i) => (
          <li key={i}>
            <span>{i + 1}</span>
            <i style={{ width: `${Math.max(6, (n / most) * 100)}%` }}>{n}</i>
          </li>
        ))}
      </ol>
    </div>
  )
}
