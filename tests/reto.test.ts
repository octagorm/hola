import { describe, expect, it } from 'vitest'
import { GAME } from '../src/app/data/games'
import { WORDS } from '../src/app/data/words'
import { emptyBank, known, withStart } from '../src/app/lib/bank'
import {
  GOALS,
  retoOf,
  retoPlayed,
  retosDone,
  weekOf,
} from '../src/app/lib/reto'
import type { Bank } from '../src/app/lib/bank'

const DAY = 86_400_000
// A Tuesday
const now = new Date(2026, 11, 22, 12).getTime()

const learner = (): Bank => {
  const b = emptyBank()
  for (const w of WORDS) b.cards[w.id] = known(now)
  return b
}
const games = (b: Bank, t = now, hear = true) =>
  retoOf(b, t, hear).map((r) => r.game)

describe('El reto de la semana', () => {
  it('begins on Mondays, at three in the night', () => {
    expect(weekOf(now)).toBe('2026-12-21')
    expect(weekOf(new Date(2026, 11, 27, 23).getTime())).toBe('2026-12-21')
    expect(weekOf(new Date(2026, 11, 28, 1).getTime())).toBe('2026-12-21')
    expect(weekOf(new Date(2026, 11, 28, 4).getTime())).toBe('2026-12-28')
  })

  it('has three games with a goal each, the same all week', () => {
    for (const b of [learner(), withStart(emptyBank(), now), emptyBank()])
      for (let w = -3; w < 30; w++) {
        const t = now + w * 7 * DAY
        for (const hear of [true, false]) {
          const list = games(b, t, hear)
          expect(new Set(list).size).toBe(3)
          expect(games(b, t + 3 * DAY, hear)).toEqual(list)
          for (const g of list) {
            expect(GAME[g], g).toBeTruthy()
            expect(GOALS[g], g).toBeTruthy()
          }
        }
      }
  })

  it('comes round to every game', () => {
    const b = learner()
    const seen = new Set(
      Array.from({ length: 8 }, (_, w) => games(b, now + w * 7 * DAY)).flat(),
    )
    expect([...seen].sort()).toEqual(Object.keys(GOALS).sort())
  })

  it('counts a goal reached, once, in its week alone', () => {
    let b = learner()
    const [a, c, d] = games(b)
    const need = (g: string) => GOALS[g]?.need ?? 0
    expect(retoPlayed(b, a, need(a) - 1, now)).toBe(b)
    const other = Object.keys(GOALS).find((g) => ![a, c, d].includes(g)) ?? ''
    expect(retoPlayed(b, other, 99, now)).toBe(b)
    b = retoPlayed(b, a, need(a), now)
    expect(retoOf(b, now).filter((r) => r.done)).toHaveLength(1)
    expect(retoPlayed(b, a, 99, now + 1)).toBe(b)
    expect(retoOf(b, now + 7 * DAY).some((r) => r.done)).toBe(false)
    expect(retosDone(b)).toEqual([])
    b = retoPlayed(b, c, need(c), now)
    b = retoPlayed(b, d, need(d), now)
    expect(games(b)).toEqual([a, c, d])
    expect(retosDone(b)).toEqual(['2026-12-21'])
  })

  it('keeps what was done where there is no voice', () => {
    let b = learner()
    const ear = games(b).at(-1) ?? ''
    b = retoPlayed(b, ear, GOALS[ear]?.need ?? 0, now)
    expect(games(b, now, false)).toContain(ear)
    expect(games(b, now, false)).toHaveLength(3)
  })
})
