import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Delete, Timer } from 'lucide-react'
import { article, meaning } from '../data/words'
import { FACES, MARISOL, PLATO, marisol, wide } from '../data/fondos'
import { PICTURES } from '../data/pictures'
import {
  HURRY,
  LINES,
  PER_LETTER,
  asks,
  helpFor,
  isRight,
  ring,
  streakLine,
  weightFor,
} from '../lib/rosco'
import { letters } from '../lib/spanish'
import { blip } from '../lib/sound'
import { recorded, say } from '../lib/speech'
import { useStore } from '../lib/store'
import { NEEDS, clueCount } from '../lib/today'
import { TodayNext, useBack } from '../daily'
import { Es, KEY_ROWS, Speak, useFont, useLetterKeys } from '../ui'
import type { ReactNode } from 'react'
import type { Face } from '../data/fondos'
import type { Clue, LineKind } from '../lib/rosco'
import './rosco.css'

// El rosco, after the ring of letters in the TV quiz Pasapalabra: a word
// for each letter from its meaning in Norwegian, said in Spanish (decir).
// «Pasapalabra» leaves a letter for the next time round, when it comes back
// with a letter of the word given. Marisol presents it: she asks, cheers
// and commiserates, in Spanish with its Norwegian under. The clock is only
// for who asks for one. A ring of cream discs in a mustard studio, like its
// tile.

const FONTS =
  'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;0,6..96,700;0,6..96,900;1,6..96,500;1,6..96,700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap'

// Fewer letters than this make no ring
const LEAST = 8

type Status = 'right' | 'wrong' | 'pass'

export default function Rosco() {
  useFont(FONTS)
  const { bank } = useStore()
  const back = useBack('rosco')
  const [round, setRound] = useState(() => ({
    n: 0,
    clues: ring(bank, Date.now()),
  }))
  const enough = round.clues.length >= LEAST && clueCount(bank) >= NEEDS.rosco

  return (
    <div className={`r6 ${PICTURES.has(PLATO) ? 'painted' : ''}`}>
      {PICTURES.has(PLATO) && (
        <picture className="r6-set" aria-hidden="true">
          <source media="(min-width: 700px)" srcSet={`/${wide(PLATO)}.webp`} />
          <img src={`/${PLATO}.webp`} alt="" />
        </picture>
      )}
      <div className="r6-col">
        {enough ? (
          <Game
            key={round.n}
            clues={round.clues}
            back={back}
            onAgain={() =>
              setRound((r) => ({ n: r.n + 1, clues: ring(bank, Date.now()) }))
            }
          />
        ) : (
          <TooFew back={back} />
        )}
      </div>
    </div>
  )
}

function Top({ back, score }: { back: string; score?: [number, number] }) {
  return (
    <header className="r6-top">
      <a className="r6-round" href={back} aria-label="Tilbake">
        <ArrowLeft />
      </a>
      <h1>
        El rosco<small>Bokstavringen</small>
      </h1>
      {score && (
        <span className="r6-score">
          <b>{score[0]}</b> riktige <i /> <b>{score[1]}</b> igjen
        </span>
      )}
    </header>
  )
}

function TooFew({ back }: { back: string }) {
  const { bank } = useStore()
  const clues = clueCount(bank)
  return (
    <>
      <Top back={back} />
      <section className="r6-card">
        <p className="kick">Ikke ennå</p>
        <h2>Ringen trenger flere ord</h2>
        <p>
          Bokstavringen lages av ordene du har møtt, ett for hver bokstav, og
          det trengs minst {NEEDS.rosco} som kan være et hint. Hilsener og
          uttrykk kan ikke det. Du har {clues}.
        </p>
        <div className="acts">
          <a className="r6-btn gold" href="#nuevas">
            Lær nye ord
          </a>
          <a className="r6-link" href="#">
            Til forsiden
          </a>
        </div>
      </section>
    </>
  )
}

// The answer typed, with or without the noun's article
const answers = (typed: string, c: Clue) =>
  isRight(typed, c) ||
  ['EL', 'LA', 'LOS', 'LAS'].some((a) => letters(typed) === a + c.answer)

interface Line {
  es: string
  no: string
}
const pick = (kind: LineKind): Line => {
  const all: ReadonlyArray<Line> = LINES[kind]
  return all[Math.floor(Math.random() * all.length)]
}

// Marisol's bust beside what she says, in the face of the moment, her
// mouth moving while she is heard
const PAINTED = FACES.every((f) => PICTURES.has(marisol(f)))

function Host({
  line,
  face,
  talking,
  children,
}: {
  line: Line | null
  face: Face
  talking: boolean
  children?: ReactNode
}) {
  return (
    <div className={`r6-host ${PAINTED ? '' : 'plain'}`}>
      {PAINTED && (
        <div className={`r6-bust ${face}`} aria-hidden="true">
          <div className={talking ? 'wait talking' : face}>
            {FACES.map((f) => (
              <img
                key={f}
                className={f}
                src={`/${MARISOL}-${f}.webp`}
                alt=""
                draggable={false}
              />
            ))}
          </div>
        </div>
      )}
      <div className="r6-bubble" aria-live="polite">
        {line && (
          <p className="line">
            <b lang="es">{line.es}</b> <small>{line.no}</small>
          </p>
        )}
        {children}
      </div>
    </div>
  )
}

function Game({
  clues,
  back,
  onAgain,
}: {
  clues: Array<Clue>
  back: string
  onAgain: () => void
}) {
  const { record, setBest, points, played, settings } = useStore()
  const [status, setStatus] = useState<Array<Status | undefined>>(() =>
    clues.map(() => undefined),
  )
  const [at, setAt] = useState(0)
  const [typed, setTyped] = useState('')
  // The letter just got wrong, to show its word
  const [last, setLast] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  // How many times each letter has been passed, and the run of right ones
  const [passes, setPasses] = useState(() => clues.map(() => 0))
  const [streak, setStreak] = useState(0)
  // What Marisol says, her face, and whether she is heard saying it
  const [line, setLine] = useState<Line | null>(LINES.hello[0])
  const [face, setFace] = useState<Face>('wait')
  const [talking, setTalking] = useState(false)
  // The clock, if asked for: the seconds left
  const [secs, setSecs] = useState<number | null>(null)
  const turn = useRef(0)

  // One thing after another, until something else is said. Her lines are
  // hers alone: without a recording they are only read
  const speak = async (...texts: Array<string | null>) => {
    const n = ++turn.current
    if (!settings.autoplay) return
    for (const t of texts) {
      if (!t) continue
      const hers = t.startsWith('*')
      const text = hers ? t.slice(1) : t
      if (hers && !recorded(text)) continue
      setTalking(hers)
      await say(text)
      if (turn.current !== n) return
    }
    setTalking(false)
  }
  const ask = (i: number) => `*${asks(clues[i].letter, clues[i].starts)}`

  // She opens the round, and whatever she is saying ends with the page
  useEffect(() => {
    void speak(`*${LINES.hello[0].es}`, ask(0))
    return () => {
      turn.current++
    }
  }, [])

  const open = (s: Array<Status | undefined>) =>
    s.flatMap((x, i) => (x === 'right' || x === 'wrong' ? [] : [i]))
  const right = status.filter((x) => x === 'right').length
  const left = open(status).length

  const end = (s: Array<Status | undefined>, timeUp = false) => {
    const n = s.filter((x) => x === 'right').length
    const l = pick(timeUp ? 'time' : n === s.length ? 'full' : 'end')
    setLine(l)
    setFace(timeUp && n < s.length / 2 ? 'kind' : 'glad')
    void speak(`*${l.es}`)
    setOver(true)
    setBest('rosco', n)
    if (n) points(n)
    played('rosco', n)
    setTimeout(() => blip('win'), 400)
  }

  // On to the next letter still open, after this one, with her line about
  // the last; and once round, that there is another
  const onward = (s: Array<Status | undefined>, l: Line, after?: string) => {
    const rest = open(s)
    if (!rest.length) return end(s)
    const next = rest.find((i) => i > at)
    const to = next ?? rest[0]
    setAt(to)
    setTyped('')
    setLine(l)
    const lap = next === undefined ? LINES.lap[0] : null
    void speak(`*${l.es}`, after ?? null, lap && `*${lap.es}`, ask(to))
  }

  // The clock ticks only while the page is seen
  useEffect(() => {
    if (secs === null || over) return
    if (secs <= 0) {
      blip('wrong')
      end(status, true)
      return
    }
    const t = setInterval(() => {
      if (document.hidden) return
      setSecs((x) => (x === null ? x : x - 1))
      if (secs - 1 === HURRY) {
        setLine(LINES.hurry[0])
        void speak(`*${LINES.hurry[0].es}`)
      }
    }, 1000)
    return () => clearInterval(t)
  }, [secs, over])

  // A cheer does not last: her face goes back to waiting
  useEffect(() => {
    if (over || face === 'wait') return
    const t = setTimeout(() => setFace('wait'), 2200)
    return () => clearTimeout(t)
  }, [face, at, over])

  const answer = () => {
    if (over || !typed) return
    const c = clues[at]
    const ok = answers(typed, c)
    const s = status.map((x, i) => (i === at ? (ok ? 'right' : 'wrong') : x))
    record(c.word.id, ok, ok ? weightFor(passes[at]) : 1, 'decir')
    setStatus(s)
    setLast(ok ? null : at)
    const run = ok ? streak + 1 : 0
    setStreak(run)
    setFace(ok ? 'glad' : 'kind')
    blip(ok ? 'right' : 'wrong')
    if (ok) onward(s, streakLine(run) ?? pick('right'))
    else onward(s, pick('wrong'), c.word.es)
  }

  const pass = () => {
    if (over) return
    const s = status.map((x, i) => (i === at ? 'pass' : x))
    setStatus(s)
    setPasses(passes.map((n, i) => (i === at ? n + 1 : n)))
    setLast(null)
    setStreak(0)
    blip('tap')
    onward(s, pick('pass'))
  }

  // The rest left unanswered, and the ring ends
  const stop = () => {
    if (over) return
    end(status)
  }

  const onKey = (k: string) => {
    if (over) return
    if (k === 'Enter') answer()
    else if (k === 'Backspace') setTyped((t) => t.slice(0, -1))
    else setTyped((t) => (t.length < 16 ? t + k : t))
  }
  useLetterKeys(onKey, !over)

  // Space passes the word
  useEffect(() => {
    if (over) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as HTMLElement | null)?.closest('button, a, input')) return
      e.preventDefault()
      pass()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const c = clues[at]
  const a = article(c.word)
  const n = clues.length
  const help = helpFor(c, passes[at])
  const fresh = status.every((x) => x === undefined)
  const all = n * PER_LETTER

  return (
    <>
      <Top back={back} score={[right, over ? 0 : left]} />
      {over && right === n && <Confetti />}
      <div className={`r6-play ${over ? 'over' : ''}`}>
        <div className="r6-ring" style={{ ['--k' as string]: n }}>
          {clues.map((x, i) => (
            <span
              key={x.letter}
              className={`r6-egg ${status[i] ?? ''} ${!over && i === at ? 'at' : ''}`}
              style={{ ['--a' as string]: `${(360 / n) * i}deg` }}
              aria-label={`${x.letter}${status[i] === 'right' ? ', riktig' : status[i] === 'wrong' ? ', feil' : ''}`}
            >
              {x.letter}
            </span>
          ))}
          <div className="r6-dome">
            {secs === null ? (
              <i className="bulbs" aria-hidden="true" />
            ) : (
              <i
                className={`clock ${secs <= HURRY ? 'low' : ''}`}
                style={{ ['--t' as string]: secs / all }}
                role="timer"
                aria-label={`${secs} sekunder igjen`}
              />
            )}
            {over ? (
              <div className="end">
                <b>{right}</b>
                <span>av {n}</span>
              </div>
            ) : (
              <div className="clue" aria-live="polite">
                <p className="how">
                  {c.starts ? 'Empieza por' : 'Contiene'} <b>{c.letter}</b>
                  <small>{c.starts ? 'begynner på' : 'inneholder'}</small>
                </p>
                <p className="mean">
                  {meaning(c.word)}
                  {a && (
                    <em>
                      {' '}
                      (
                      <span className={c.word.g === 'f' ? 'g-f' : 'g-m'}>
                        {a.art}
                      </span>{' '}
                      …)
                    </em>
                  )}
                </p>
                {help && !typed ? (
                  <p className="typed help" aria-label={`Begynner med ${help}`}>
                    {help}
                    <i>{'·'.repeat(c.answer.length - help.length)}</i>
                  </p>
                ) : (
                  <p className={`typed ${typed ? '' : 'empty'}`}>
                    {typed || '·'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {over ? (
          <Result clues={clues} status={status} onAgain={onAgain}>
            <Host line={line} face={face} talking={talking} />
          </Result>
        ) : (
          <>
            <Host line={line} face={face} talking={talking}>
              <p className="r6-note">
                {last !== null ? (
                  <>
                    {clues[last].letter}: det var{' '}
                    <b lang="es">
                      <Es w={clues[last].word} peek />
                    </b>{' '}
                    · {meaning(clues[last].word)}
                  </>
                ) : help ? (
                  `Ordet begynner med ${help}, og har ${c.answer.length} bokstaver.`
                ) : streak > 1 ? (
                  `${streak} på rad!`
                ) : fresh ? (
                  secs === null ? (
                    <button
                      type="button"
                      className="r6-chip"
                      onClick={() => setSecs(all)}
                    >
                      <Timer aria-hidden="true" /> Spill med klokke
                    </button>
                  ) : (
                    `Du har ${clockOf(all)}. Lykke til!`
                  )
                ) : (
                  'Hopp over det du ikke kan. Neste gang får du en bokstav.'
                )}
              </p>
            </Host>
            <div className="r6-acts">
              <button type="button" className="r6-btn" onClick={pass}>
                Pasapalabra
              </button>
              <button
                type="button"
                className="r6-btn gold"
                onClick={answer}
                disabled={!typed}
              >
                Svar
              </button>
            </div>
            <div className="r6-keys" aria-label="Tastatur">
              {KEY_ROWS.map((row, i) => (
                <div key={i}>
                  {row.map((k) => (
                    <button key={k} type="button" onClick={() => onKey(k)}>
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
            <p className="r6-stop">
              <button type="button" className="r6-link" onClick={stop}>
                Stopp her
              </button>
            </p>
          </>
        )}
      </div>
    </>
  )
}

const clockOf = (secs: number) => {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m} minutter${s ? ` og ${s} sekunder` : ''}`
}

// Cut paper falling over the studio, for a full ring
function Confetti() {
  return (
    <div className="r6-confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${((i * 53) % 24) / 10}s`,
            animationDuration: `${3.4 + ((i * 29) % 20) / 10}s`,
          }}
        />
      ))}
    </div>
  )
}

function Result({
  clues,
  status,
  onAgain,
  children,
}: {
  clues: Array<Clue>
  status: Array<Status | undefined>
  onAgain: () => void
  children: ReactNode
}) {
  const { bank } = useStore()
  const right = status.filter((x) => x === 'right').length
  const best = bank.best.rosco ?? right
  const missed = clues.flatMap((c, i) =>
    status[i] === 'right' ? [] : [{ c, s: status[i] }],
  )
  return (
    <section className="r6-card r6-result">
      {children}
      <p className="kick">
        {right === clues.length ? '¡Rosco completo!' : 'Fin del rosco'}
      </p>
      <h2>
        {right} av {clues.length} bokstaver
      </h2>
      <p>
        {right && right >= best
          ? 'Din beste ring hittil.'
          : best
            ? `Din beste ring: ${best}.`
            : 'Ordene under kommer igjen i øvelsene.'}
      </p>
      {missed.length > 0 && (
        <>
          <h3>Ordene du ikke fikk</h3>
          <ul>
            {missed.map(({ c, s }) => (
              <li key={c.letter}>
                <i>{c.letter}</i>
                <b lang="es">
                  <Es w={c.word} peek />
                </b>
                <span>
                  {meaning(c.word)}
                  {s !== 'wrong' && ' · ikke svart'}
                </span>
                <Speak
                  text={c.word.es}
                  small
                  label={`Hør ${c.word.es}`}
                  className="r6-speak"
                />
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="acts">
        <TodayNext page="rosco" className="r6-btn gold" />
        <button type="button" className="r6-btn" onClick={onAgain}>
          En ring til
        </button>
        <a className="r6-link" href="#">
          Til forsiden
        </a>
      </div>
    </section>
  )
}
