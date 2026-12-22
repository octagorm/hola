import { GAME } from '../data/games.ts'
import { counts, dayKey } from './bank.ts'
import { clueCount, ready } from './today.ts'
import type { Bank } from './bank.ts'

// El reto de la semana: three games a week, one of each kind, each with a
// goal within reach. All three done before the week is out gives the next
// of a year's feast stamps (data/fiestas.ts). Which three is worked out
// from the week itself, so every device has the same ones, and only what
// is done is kept: bank.reto, by the week's Monday and the game,
// "2026-12-21/sopa" → when.

export const THREE = 3

// The games by kind, as the home page has them, without Palabras, whose
// games are long
const KINDS = [
  ['palabra', 'sopa', 'reloj', 'crucigrama', 'rosco', 'cadena', 'letras'],
  ['elola', 'porpara', 'tiempos', 'orden', 'acento'],
  ['numeros', 'tapas', 'rastro', 'taxi', 'sonidos'],
]

// What each game asks: the score it gives when played to its end
// (`played` in lib/store.tsx) must be at least `need`
export const GOALS: Record<string, { need: number; no: string } | undefined> = {
  palabra: { need: 1, no: 'Finn dagens ord' },
  sopa: { need: 1, no: 'Finn alle ordene i lista' },
  reloj: { need: 4, no: 'Redd 4 av 5 ord' },
  crucigrama: { need: 1, no: 'Løs et kryssord uten å vise svarene' },
  rosco: { need: 12, no: 'Klar 12 bokstaver' },
  cadena: { need: 5, no: 'Koble på 5 vogner uten hjelp' },
  letras: { need: 30, no: 'Sett ord med 30 bokstaver til sammen' },
  elola: { need: 12, no: 'Få 12 riktige før lyset brenner ned' },
  porpara: { need: 7, no: 'Få 7 av 10 riktige' },
  tiempos: { need: 6, no: 'Få 6 av 8 riktige' },
  orden: { need: 5, no: 'Legg 5 setninger riktig på første forsøk' },
  acento: { need: 7, no: 'Få 7 av 10 riktige' },
  numeros: { need: 4, no: 'Få 4 tall riktige' },
  tapas: { need: 3, no: 'Server 3 gjester riktig med en gang' },
  rastro: { need: 2, no: 'Kjøp 2 ting på markedet' },
  taxi: { need: 15, no: 'Samle 15 stjerner på en vakt' },
  sonidos: { need: 7, no: 'Få 7 riktige' },
}

// The week's Monday, as a day's key; the week turns with the day, at
// three in the night
export function weekOf(now: number): string {
  const [y, m, d] = dayKey(now).split('-').map(Number)
  const day = new Date(Date.UTC(y, m - 1, d))
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7))
  return day.toISOString().slice(0, 10)
}

// Weeks since a Monday long ago, which turns each kind's games
const FIRST = Date.UTC(2026, 11, 21)
const weekNo = (week: string) =>
  Math.round((Date.parse(week) - FIRST) / (7 * 86_400_000))

const mod = (n: number, k: number) => ((n % k) + k) % k

export const retoKey = (week: string, game: string) => `${week}/${game}`

const doneIn = (bank: Bank, week: string) =>
  Object.keys(bank.reto).flatMap((k) =>
    bank.reto[k] && k.startsWith(`${week}/`) ? [k.slice(week.length + 1)] : [],
  )

// The week's three games: those done already, and the kinds' own for the
// week, each the first from its place in turn that can be played with the
// words met. Without a Spanish voice the listening ones are left out.
export function retoOf(
  bank: Bank,
  now: number,
  hear = true,
): Array<{ game: string; done: boolean }> {
  const week = weekOf(now)
  const met = counts(bank, now).met
  const clues = clueCount(bank)
  const n = weekNo(week)
  const done = doneIn(bank, week).filter((g) => GAME[g])
  const kinds = (hear ? KINDS : KINDS.slice(0, 2)).map((ids) =>
    ids
      .map((_, i) => ids[mod(n + i, ids.length)])
      .filter((g) => ready(g, met, clues)),
  )
  const list = kinds.map(
    (ids) => ids.find((g) => done.includes(g)) ?? ids.at(0),
  )
  // Fewer kinds than games, or a kind with none to play: the next ones
  const spare = kinds.flatMap((ids) => ids.slice(1))
  const out = [
    ...new Set([
      ...list.flatMap((g) => (g && done.includes(g) ? [g] : [])),
      ...done,
      ...list.flatMap((g) => g ?? []),
      ...spare,
    ]),
  ].slice(0, THREE)
  // (in the kinds' order, so that a game done does not move)
  const place = (g: string) => KINDS.findIndex((ids) => ids.includes(g))
  return out
    .sort((a, b) => place(a) - place(b))
    .map((game) => ({ game, done: done.includes(game) }))
}

// The bank after a game played to its end with a score: noted if it is one
// of the week's and the goal is reached
export function retoPlayed(
  bank: Bank,
  game: string,
  score: number,
  now: number,
  hear = true,
): Bank {
  const goal = GOALS[game]
  if (!goal || score < goal.need) return bank
  const key = retoKey(weekOf(now), game)
  if (bank.reto[key]) return bank
  if (!retoOf(bank, now, hear).some((r) => r.game === game)) return bank
  return { ...bank, reto: { ...bank.reto, [key]: now } }
}

// The weeks whose three were all done, the first first: a stamp for each
export function retosDone(bank: Bank): Array<string> {
  const n: Record<string, number> = {}
  for (const k of Object.keys(bank.reto)) {
    const week = k.split('/')[0]
    if (bank.reto[k]) n[week] = (n[week] ?? 0) + 1
  }
  return Object.keys(n)
    .filter((w) => n[w] >= THREE)
    .sort()
}
