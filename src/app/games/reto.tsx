import { ArrowRight, Check } from 'lucide-react'
import { GAME } from '../data/games'
import { FIESTAS, fiestaOf } from '../data/fiestas'
import { GOALS, retoOf, retosDone, weekOf } from '../lib/reto'
import { canHear } from '../lib/speech'
import { useStore } from '../lib/store'
import { inWords } from '../lib/today'
import { Page } from '../ui'
import { EmptyStamp, FeastStamp, GameIcon } from '../art'
import type { GameIconId } from '../art'

// El reto de la semana: the week's three games (lib/reto.ts), each with
// its goal, the stamp all three give, and the stamps of the weeks before

const DAY = 86_400_000

// A day's key as «21. des.»
const date = (key: string, plus = 0) =>
  new Date(Date.parse(key) + plus * DAY).toLocaleDateString('nb-NO', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

export default function Reto() {
  const { bank } = useStore()
  const now = Date.now()
  const week = weekOf(now)
  const list = retoOf(bank, now, canHear() !== false)
  const left = list.filter((r) => !r.done).length
  const weeks = retosDone(bank)
  const won = weeks.includes(week)
  // The stamp to be had this week, or just got
  const n = won ? weeks.indexOf(week) + 1 : weeks.length + 1
  const fiesta = fiestaOf(n)
  // Past Christmas the year begins again
  const lap = Math.floor((n - 1) / FIESTAS.length)
  const from = lap * FIESTAS.length

  return (
    <Page es="El reto de la semana" title="Ukens utfordring">
      <div className="q-reto">
        <section className={`q-frame q-card head ${won ? 'won' : ''}`}>
          {won ? (
            <FeastStamp fiesta={fiesta} n={n} className="fx-stamp" />
          ) : (
            <EmptyStamp label={`${list.length - left} / ${list.length}`} />
          )}
          <div>
            <div className="q-label">
              {date(week)} – {date(week, 6)}
            </div>
            <h2 lang={won ? 'es' : undefined}>
              {won
                ? fiesta.es
                : left === list.length
                  ? 'Tre spill, ett stempel'
                  : `${left === 1 ? 'Ett' : 'To'} igjen`}
            </h2>
            <p>
              {won
                ? `${fiesta.no}. Du klarte alle tre, og nye spill kommer på mandag.`
                : 'Klar målet i alle tre spillene før uka er omme, så får du et stempel fra en spansk fest. Du kan prøve så mange ganger du vil.'}
            </p>
          </div>
        </section>

        <ol className="games">
          {list.map(({ game, done }) => (
            <li key={game}>
              <a
                className={`q-frame q-box ${done ? 'done' : ''}`}
                href={`#${game}`}
              >
                <GameIcon id={game as GameIconId} className="icon" />
                <span>
                  <b lang="es">{GAME[game]?.es}</b>
                  <small>{GOALS[game]?.no}</small>
                </span>
                {done ? (
                  <Check className="ok" aria-label="klart" />
                ) : (
                  <ArrowRight aria-hidden="true" />
                )}
              </a>
            </li>
          ))}
        </ol>

        <p className="q-label">
          Las fiestas{' '}
          <span>
            · stemplene dine
            {lap > 0 ? `, runde nummer ${inWords(lap + 1)}` : ''}
          </span>
        </p>
        <ol className="q-stamps">
          {FIESTAS.map((f, i) => {
            const at = weeks.at(from + i)
            const got = from + i < weeks.length
            const next = from + i === weeks.length
            return (
              <li key={f.id} className={got ? 'got' : next ? 'next' : ''}>
                {got ? (
                  <FeastStamp fiesta={f} n={i + 1} />
                ) : (
                  <EmptyStamp label={next ? 'neste' : `${i + 1}`} />
                )}
                <b lang="es">{f.es}</b>
                <small>
                  {got && at ? date(at) : next && !won ? 'neste stempel' : ''}
                </small>
              </li>
            )
          })}
        </ol>
      </div>
    </Page>
  )
}
