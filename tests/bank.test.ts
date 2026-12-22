import { describe, expect, it } from 'vitest'
import {
  DAY,
  KNOWN,
  akin,
  answer,
  answerCard,
  counts,
  dayKey,
  emptyBank,
  known,
  level,
  merge,
  newCard,
  recall,
  same,
  stable,
  startAt,
  startPreview,
  strangers,
  streak,
  toMeet,
  unmet,
  weakest,
  withStart,
} from '../src/app/lib/bank'
import {
  DAILY_GAMES,
  FADING,
  NEEDS,
  chapterLine,
  clueCount,
  dayNumber,
  fadingWords,
  memory,
  minutesFor,
  plan,
  ready,
  retheme,
  summary,
  toHear,
} from '../src/app/lib/today'
import { TAUGHT, WORD, WORDS } from '../src/app/data/words'
import {
  KNOWN_AT_START,
  LEVELS,
  PRACTISED_AT_START,
  START,
  THEMES_AT_START,
} from '../src/app/data/start'
import { THEME } from '../src/app/data/themes'
import type { Bank, Card } from '../src/app/lib/bank'

const now = Date.UTC(2026, 9, 22, 12)

describe('memory', () => {
  it('fades to 90 % after its stability in days', () => {
    expect(recall({ s: 2, t: now }, now + 2 * DAY)).toBeCloseTo(0.9, 2)
  })

  it('grows more from practice spaced out than crammed', () => {
    const m = { s: 1, t: now }
    const soon = answer(m, true, now + DAY / 24)
    const later = answer(m, true, now + 3 * DAY)
    expect(later.s).toBeGreaterThan(soon.s)
  })

  it('falls below known on a real slip', () => {
    expect(answer({ s: 10, t: now }, false, now + DAY).s).toBeLessThan(KNOWN)
  })
})

describe('a card', () => {
  it('shows a word in Spanish alone once reading it holds', () => {
    expect(level(undefined, now)).toBe(0)
    expect(level(newCard(now), now)).toBe(1)
    expect(level(known(now), now)).toBe(2)
  })

  it('learns only the link asked about when it is understanding', () => {
    const c = answerCard(newCard(now), ['leer'], true, now + DAY)
    expect(c.leer.s).toBeGreaterThan(c.decir.s)
    expect(c.decir).toEqual(newCard(now).decir)
  })

  it('counts a word come up with as understood too, but not a miss', () => {
    const c = answerCard(newCard(now), ['decir'], true, now + DAY)
    expect(c.leer.s).toBe(c.decir.s)
    expect(c.leer.t).toBe(now + DAY)
    // (one answer, logged once)
    expect(c.log).toHaveLength(1)
    const x = answerCard(newCard(now), ['decir'], false, now + DAY)
    expect(x.leer).toEqual(newCard(now).leer)
  })

  it('has its most faded link practised', () => {
    const c = { ...known(now), decir: { s: 0.05, t: now } }
    expect(weakest(c, now + DAY, () => 0)).toBe('decir')
    expect(weakest(c, now + DAY, () => 0, ['leer'])).toBe('leer')
  })

  it('reads a card saved with hearing apart as the better of the two', () => {
    const t = now - 10 * DAY
    const old = (leer: number, oir: number) => ({
      cards: {
        hola: {
          ...newCard(t),
          leer: { s: leer, t },
          oir: { s: oir, t: t + DAY },
        },
      },
    })
    const heard = merge(old(0.5, 6), emptyBank()).cards.hola
    expect(heard?.leer).toEqual({ s: 6, t: t + DAY })
    expect(heard).not.toHaveProperty('oir')
    const read = merge(old(9, 0.2), emptyBank()).cards.hola
    expect(read?.leer).toEqual({ s: 9, t })
    expect(read).not.toHaveProperty('oir')
  })
})

describe('two banks merged', () => {
  it('keep each link answered last and the larger points', () => {
    const a = emptyBank()
    const b = emptyBank()
    a.cards['el gato'] = { ...newCard(now), leer: { s: 3, t: now + 5 } }
    b.cards['el gato'] = { ...newCard(now), decir: { s: 4, t: now + 9 } }
    a.days['2026-10-22'] = 5
    b.days['2026-10-22'] = 9
    const m = merge(a, b)
    expect(m.cards['el gato']?.leer.s).toBe(3)
    expect(m.cards['el gato']?.decir.s).toBe(4)
    expect(m.days['2026-10-22']).toBe(9)
  })

  it('read a bank saved before a field existed', () => {
    const m = merge({ cards: {} }, emptyBank())
    expect(m.palabra).toEqual({})
  })

  // Two copies as late as each other: each device must keep the same one,
  // or they save their own over the other's for ever
  const path = (arg: string): Bank['path'] => ({
    d: '2026-10-25',
    t: now,
    steps: [{ k: 'game', arg }],
    met: 0,
    known: 0,
    s0: {},
  })
  const ties = (): Array<[Bank, Bank]> => {
    const a = emptyBank()
    const b = emptyBank()
    a.cards['el gato'] = { ...newCard(now), n: 2, leer: { s: 3, t: now } }
    b.cards['el gato'] = { ...newCard(now), n: 1, leer: { s: 5, t: now } }
    a.path = path('palabra')
    b.path = path('rosco')
    a.place.cuento = { p: 3, t: now }
    b.place.cuento = { p: 7, w: 2, t: now }
    a.theme = { on: [{ id: 'mancha', p: 1 }], t: now }
    b.theme = { on: [{ id: 'mancha', p: 2 }], t: now }
    const c = emptyBank()
    c.cards['el gato'] = newCard(now)
    // The same bank, with its keys in another order, as localStorage keeps it
    const sorted = JSON.parse(stable(c)) as Bank
    return [
      [a, b],
      [c, sorted],
    ]
  }

  it('keep the same of two as late, whichever is merged into which', () => {
    for (const [a, b] of ties())
      expect(same(merge(a, b), merge(b, a))).toBe(true)
  })

  it('settle when two devices sync through the account', () => {
    // As Synced does (lib/account.tsx): each copy from the account is
    // merged in, and saved back if the account's differs; every save comes
    // back to both devices
    for (const [a, b] of ties()) {
      const devices = [a, b]
      let saved: string | null = null
      let saves = 0
      const queue = [0, 1]
      while (queue.length && saves < 50) {
        const i = queue.shift() ?? 0
        const remote = saved === null ? null : (JSON.parse(saved) as Bank)
        devices[i] = merge(devices[i], remote ?? emptyBank())
        if (!remote || !same(devices[i], remote)) {
          saved = JSON.stringify(devices[i])
          saves++
          queue.push(0, 1)
        }
      }
      expect(saves).toBeLessThanOrEqual(2)
      expect(same(devices[0], devices[1])).toBe(true)
    }
  })

  // The same, for banks of every kind: whatever merge comes to keep, two
  // or three devices must stop saving. Random banks from a seed, small
  // numbers so that ties are many, each as the page holds it (read
  // through merge, lib/store.tsx)
  it('settle whatever the banks hold', () => {
    let seed = 11
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const n = (k: number) => Math.floor(r() * k)
    const maybe = <T extends object>(p: number, x: T) => (r() < p ? x : {})
    const ids = [KNOWN_AT_START[0], PRACTISED_AT_START[0], 'zz otro']
    const link = () => ({
      s: n(3),
      t: n(4),
      ...maybe(0.4, { d: n(3) + 4 }),
      ...maybe(0.2, { l: n(3) }),
      ...maybe(0.2, { f: 1 as const }),
    })
    const log = () =>
      Array.from({ length: n(10) }, () => [
        n(4),
        n(2) ? 'leer' : 'decir',
        n(3) - 1,
        n(3),
        n(3),
      ]).sort((a, b) => Number(a[0]) - Number(b[0]))
    const some = (): Bank => {
      const b = emptyBank()
      for (const id of ids) {
        if (r() < 0.8)
          b.cards[id] = {
            leer: link(),
            decir: link(),
            t: n(4),
            n: n(3),
            x: n(2),
            i: n(4),
            ...maybe(0.3, { z: 1 as const }),
            ...maybe(0.6, { log: log() as Card['log'] }),
          }
        if (r() < 0.25) b.later[id] = n(4)
        if (r() < 0.25) b.reto[`2026-12-21/${id}`] = n(4)
      }
      if (r() < 0.8)
        b.path = { ...path('abc'[n(3)]), d: `2026-10-2${n(2)}` } as Bank['path']
      if (r() < 0.8)
        b.place.cuento = { p: n(3), t: n(2), ...maybe(0.5, { w: n(3) }) }
      b.theme = { on: [{ id: 'mancha', p: (n(3) + 1) as 1 | 2 | 3 }], t: n(2) }
      if (r() < 0.6) b.base = { l: n(4) as 0 | 1 | 2 | 3, t: n(4) }
      b.days.d = n(5)
      // (half of them with their keys in order, as localStorage keeps them)
      return merge(n(2) ? (JSON.parse(stable(b)) as Bank) : b, emptyBank())
    }
    for (let k = 0; k < 400; k++) {
      const devices = k % 2 ? [some(), some()] : [some(), some(), some()]
      const account: { bank: Bank | null } = { bank: null }
      let saves = 0
      const queue = devices.map((_, i) => i)
      const save = (b: Bank) => {
        account.bank = merge(JSON.parse(JSON.stringify(b)) as Bank, emptyBank())
        saves++
        queue.push(...devices.map((_, i) => i))
      }
      while (queue.length && saves < 40) {
        const i = queue.shift() ?? 0
        const theirs = account.bank
        const both = merge(devices[i], theirs ?? emptyBank())
        if (!same(both, devices[i])) devices[i] = merge(devices[i], both)
        if (!theirs || !same(both, theirs)) save(both)
        // (the save two seconds after a change)
        else if (!same(devices[i], theirs)) save(devices[i])
      }
      expect(saves, `banks ${k}`).toBeLessThan(40)
      for (const d of devices)
        expect(same(d, devices[0]), `banks ${k}`).toBe(true)
    }
  })
})

describe('the starting point', () => {
  it('lists words of the bank, each once', () => {
    const all = [...KNOWN_AT_START, ...PRACTISED_AT_START]
    for (const id of all) expect(WORD[id], id).toBeDefined()
    expect(new Set(all).size).toBe(all.length)
  })

  it('starts the simplest words known and the easy ones practised', () => {
    const b = withStart(emptyBank(), now)
    expect(b.start).toBe(START)
    for (const id of KNOWN_AT_START)
      expect(level(b.cards[id], now + 14 * DAY), id).toBe(2)
    // understood, so read without the Norwegian, but weak to come up with
    for (const id of PRACTISED_AT_START) {
      const c = b.cards[id]
      expect(level(c, now + 5 * DAY), id).toBe(2)
      if (c) expect(recall(c.decir, now), id).toBeLessThan(recall(c.leer, now))
    }
    // spread, so that they do not all fade on the same day
    const s = new Set(PRACTISED_AT_START.map((id) => b.cards[id]?.leer.s))
    expect(s.size).toBeGreaterThan(PRACTISED_AT_START.length / 2)
    // and the first warm-up is of words being practised
    const warm = plan(b, now).steps[0]
    expect(warm.k).toBe('review')
    for (const id of warm.ids ?? []) expect(PRACTISED_AT_START).toContain(id)
    // and the starting point's words, fading but never answered, hold no
    // new words back, on the first day or later
    for (const t of [now, now + 3 * DAY]) {
      const fresh = plan(b, t).steps.find((x) => x.k === 'new')
      expect(fresh?.ids).toHaveLength(4)
      expect(summary(plan(b, t), b, t).tomorrow).toBe(0)
    }
  })

  it('brings no new words once as many as the cap are being learnt, and puts off words', async () => {
    const { inWork, room } = await import('../src/app/lib/bank')
    // the starting point's words, never answered, do not count
    const b = withStart(emptyBank(), now)
    expect(inWork(b, now)).toBe(0)
    // fifty words met an hour ago and answered once, none known yet
    const met = toMeet(b)
      .filter((w) => !b.cards[w.id])
      .slice(0, 50)
    for (const w of met) b.cards[w.id] = { ...newCard(now - DAY / 24), n: 1 }
    expect(inWork(b, now)).toBe(50)
    expect(room(b, now)).toBe(0)
    expect(room(b, now, 80)).toBe(30)
    expect(plan(b, now).steps.some((x) => x.k === 'new')).toBe(false)
    // known words do not count
    for (const w of met.slice(0, 10)) b.cards[w.id] = known(now)
    expect(room(b, now)).toBe(10)
    // a word put off is met after every other, until a month has gone
    const next = toMeet(b).filter((w) => !b.cards[w.id])[0]
    const put = { ...b, later: { [next.id]: now } }
    const order = toMeet(put, now + DAY).filter((w) => !put.cards[w.id])
    expect(order[0].id).not.toBe(next.id)
    expect(order.at(-1)?.id).toBe(next.id)
    // put off on one device, the card met there before is gone on both
    const a = { ...emptyBank(), cards: { [next.id]: newCard(now - DAY / 24) } }
    const c = { ...emptyBank(), later: { [next.id]: now } }
    expect(merge(a, c).cards[next.id]).toBeUndefined()
    expect(merge(c, a).later[next.id]).toBe(now)
    // and met again since, it stays
    const again = { ...emptyBank(), cards: { [next.id]: newCard(now + 1000) } }
    expect(merge(again, c).cards[next.id]).toBeTruthy()
  })

  it('sums up the link answered today, shorter when got wrong', () => {
    const b = withStart(emptyBank(), now)
    const p = plan(b, now)
    const id = p.steps[0].ids?.[0] ?? ''
    const later = now + 60_000
    b.cards[id] = answerCard(b.cards[id], ['decir'], false, later)
    const [row] = summary(p, b, later).words
    expect(row.id).toBe(id)
    expect(row.link).toBe('decir')
    expect(row.after).toBeLessThan(row.before)
    // and leaves out a word not answered yet
    expect(summary(p, b, later).words).toHaveLength(1)
  })

  it('touches nothing learnt, and is given once', () => {
    const b = emptyBank()
    b.cards.hola = newCard(now)
    b.cards['el gato'] = answerCard(newCard(now), ['leer'], false, now)
    const s = withStart(b, now + DAY)
    expect(s.cards.hola).toBe(b.cards.hola)
    expect(s.cards['el gato']).toBe(b.cards['el gato'])
    expect(s.cards.adiós?.z).toBe(1)
    delete s.cards.adiós
    expect(withStart(s, now + 2 * DAY).cards.adiós).toBeUndefined()
  })

  it('has the easy words understood in a bank given them before', () => {
    const first = withStart(emptyBank(), now)
    const b: Bank = { ...first, start: 2 }
    const [easy, answered] = PRACTISED_AT_START
    for (const id of [easy, answered]) {
      const c = b.cards[id]
      if (c) b.cards[id] = { ...c, leer: { s: 0.5, t: now - DAY / 2 } }
    }
    b.cards[answered] = answerCard(b.cards[answered], ['decir'], true, now)
    const s = withStart(b, now + DAY)
    expect(s.start).toBe(START)
    expect(level(s.cards[easy], now + DAY), easy).toBe(2)
    expect(s.cards[easy]?.decir).toEqual(b.cards[easy]?.decir)
    expect(s.cards[answered]).toBe(b.cards[answered])
    // and a device still with the old seed takes the new one in a merge
    expect(level(merge(b, s).cards[easy], now + DAY)).toBe(2)
  })

  it('starts with the everyday themes, unless themes have been chosen', () => {
    for (const x of THEMES_AT_START) expect(THEME[x.id], x.id).toBeDefined()
    const b = withStart(emptyBank(), now)
    expect(b.theme).toEqual({ on: THEMES_AT_START, t: 0 })
    expect(toMeet(b)[0].lesson).toBe(THEMES_AT_START[0].id)
    // a bank given an earlier starting point gets them too
    const before = { ...emptyBank(), start: START - 1 }
    expect(withStart(before, now).theme.on).toEqual(THEMES_AT_START)
    // but a choice made, even of none, is kept
    const none = { ...emptyBank(), theme: { on: [], t: now } }
    expect(withStart(none, now).theme).toEqual(none.theme)
    const one = {
      ...emptyBank(),
      theme: { on: [{ id: 'cuba', p: 3 as const }], t: now },
    }
    expect(withStart(one, now).theme).toEqual(one.theme)
    // and wins in a merge, while a bank that never chose takes them
    expect(merge(b, none).theme).toEqual(none.theme)
    expect(merge(emptyBank(), b).theme.on).toEqual(THEMES_AT_START)
    expect(merge(b, emptyBank()).theme.on).toEqual(THEMES_AT_START)
  })

  it('gives way in a merge to a card with answers, however old', () => {
    const old = emptyBank()
    old.cards.hola = answerCard(newCard(now), ['leer'], true, now)
    const fresh = withStart(emptyBank(), now + 30 * DAY)
    const m = merge(fresh, old)
    expect(m.cards.hola).toEqual(old.cards.hola)
    expect(m.cards.hola?.z).toBeUndefined()
    expect(m.cards.adiós?.z).toBe(1)
    expect(m.start).toBe(START)
  })

  it('is no longer a seed once answered', () => {
    const b = withStart(emptyBank(), now)
    const c = answerCard(b.cards.hola, ['decir'], true, now + DAY)
    expect(c.z).toBeUndefined()
    expect(c.leer.s).toBeGreaterThan(b.cards.hola?.leer.s ?? 0)
  })

  it('stays known while never answered, however long ago it was given', () => {
    const b = withStart(emptyBank(), now)
    const [easy] = PRACTISED_AT_START
    expect(level(b.cards.hola, now + 200 * DAY)).toBe(2)
    expect(level(b.cards[easy], now + 200 * DAY)).toBe(2)
    expect(counts(b, now + 200 * DAY).known).toBe(counts(b, now).known)
  })

  it('starts the clock of a link guessed at when the word is first answered', () => {
    const b = withStart(emptyBank(), now)
    const [easy] = PRACTISED_AT_START
    const seed = b.cards[easy] as Card
    const at = now + 30 * DAY
    // heard and understood a month on: coming up with it is as it was
    // given, from now, not a month forgotten
    const c = answerCard(seed, ['leer'], true, at, 0.6)
    expect(c.decir).toEqual({ s: seed.decir.s, t: at })
    // and missed: understanding it is as it was given, from now
    const x = answerCard(seed, ['decir'], false, at)
    expect(x.leer).toEqual({ s: seed.leer.s, t: at })
    expect(level(x, at + DAY)).toBe(2)
    // a new word's other link is no guess, and is left alone
    const n = answerCard(newCard(now), ['leer'], true, at)
    expect(n.decir.t).toBe(now)
  })

  it('mends a bank answered before that, the same on every device', () => {
    const b = withStart(emptyBank(), now)
    const [easy] = PRACTISED_AT_START
    const seed = b.cards[easy] as Card
    const at = now + 10 * DAY
    const { z: _, ...rest } = seed
    // as an answer about `decir` left it before: `leer` still on the
    // starting point's clock
    const old: Card = { ...rest, decir: { s: 2, t: at }, t: at, n: 1 }
    const mended = merge({ cards: { [easy]: old } }, emptyBank()).cards[easy]
    expect(mended?.leer).toEqual({ s: seed.leer.s, t: at })
    expect(mended?.decir).toEqual(old.decir)
    const again = merge(
      { cards: { [easy]: mended } },
      { cards: { [easy]: old } },
    )
    expect(again.cards[easy]).toEqual(mended)
    // a seed never answered is left as it was given
    expect(merge(b, emptyBank()).cards[easy]).toEqual(seed)
  })
})

describe('another starting point', () => {
  it('has words that exist, each level holding more than the one before', () => {
    let before = -1
    for (const x of LEVELS) {
      for (const id of [...x.known, ...x.practised])
        expect(WORD[id], `${x.level} ${id}`).toBeDefined()
      const size = new Set([...x.known, ...x.practised]).size
      expect(size, x.name).toBeGreaterThan(before)
      before = size
    }
    expect(LEVELS[1].known).toEqual(KNOWN_AT_START)
    expect(LEVELS[1].practised).toEqual(PRACTISED_AT_START)
  })

  it('changes only the words never answered', () => {
    const b = withStart(emptyBank(), now)
    b.cards.hola = answerCard(b.cards.hola, ['leer'], false, now)
    b.cards['el gato'] = known(now)
    const none = startAt(b, 0, now + DAY)
    expect(none.cards.hola).toBe(b.cards.hola)
    expect(none.cards['el gato']).toBe(b.cards['el gato'])
    expect(none.cards.adiós).toBeUndefined()
    expect(Object.keys(none.cards)).toHaveLength(2)
    expect(none.base).toEqual({ l: 0, t: now + DAY })
    const lots = startAt(none, 3, now + 2 * DAY)
    expect(lots.cards.hola).toBe(b.cards.hola)
    expect(level(lots.cards.adiós, now + 2 * DAY)).toBe(2)
    const first = WORDS.find((w) => w.lesson === 'casa' && !lots.cards[w.id]?.n)
    if (first) expect(level(lots.cards[first.id], now + 2 * DAY)).toBe(2)
    expect(startPreview(lots, 0)).toEqual({ known: 0, practised: 0, kept: 2 })
  })

  it('carries over to another device in a merge', () => {
    const other = withStart(emptyBank(), now)
    other.cards['el gato'] = answerCard(undefined, ['leer'], true, now)
    // chosen on this device a day later: nothing
    const here = startAt(merge(other, emptyBank()), 0, now + DAY)
    for (const m of [merge(here, other), merge(other, here)]) {
      expect(Object.keys(m.cards)).toEqual(['el gato'])
      expect(m.base.l).toBe(0)
    }
    // and back to more: the later seeds win over the older ones
    const more = startAt(here, 2, now + 2 * DAY)
    const easy = PRACTISED_AT_START[0]
    expect(level(other.cards[easy], now + 2 * DAY)).toBe(2)
    const m = merge(other, more)
    expect(m.cards[easy]).toEqual(more.cards[easy])
    expect(m.cards['el gato']).toEqual(other.cards['el gato'])
    // a word met on the other device after the choice stays met
    const later = { ...other, cards: { ...other.cards } }
    const w = WORDS.find((x) => x.lesson === 'cuba')
    if (w) {
      later.cards[w.id] = newCard(now + 3 * DAY)
      expect(merge(here, later).cards[w.id]).toBeDefined()
    }
    // and a bank saved before a choice could be made is read as the first
    const { base: _, ...old } = other
    expect(merge(old, emptyBank()).base).toEqual({ l: 1, t: 0 })
  })

  it('keeps a notice put away on one device put away on every one', () => {
    const here = { ...emptyBank(), seen: { start: now } }
    expect(merge(emptyBank(), here).seen.start).toBe(now)
    expect(merge(here, {}).seen.start).toBe(now)
  })

  it('gives the chosen one when the starting point grows', () => {
    const b = { ...startAt(emptyBank(), 0, now), start: START - 1 }
    expect(Object.keys(withStart(b, now + DAY).cards)).toHaveLength(0)
  })
})

describe('the day’s chapter', () => {
  it('starts a new player on new words and a game', () => {
    const p = plan(emptyBank(), now)
    expect(p.steps.map((s) => s.k)).toEqual(['new', 'game', 'listen'])
    expect(p.steps[0].ids).toHaveLength(5)
  })

  it('reviews fading words first, and leaves listening out without a voice', () => {
    const b = emptyBank()
    for (const w of WORDS.slice(0, 30)) b.cards[w.id] = newCard(now - 5 * DAY)
    const p = plan(b, now, { hear: false })
    expect(p.steps[0].k).toBe('review')
    // (thirty being learnt are fading: the longest repetition, and no new
    // words until they are fewer)
    expect(p.steps[0].ids).toHaveLength(16)
    expect(p.steps.some((s) => s.k === 'new')).toBe(false)
    expect(p.steps.some((s) => s.k === 'listen')).toBe(false)
  })

  it('practises the words being learnt before the known and the starting point’s', () => {
    const b = withStart(emptyBank(), now - 20 * DAY)
    const fresh = unmet(b).slice(0, 3)
    for (const w of fresh) b.cards[w.id] = newCard(now - DAY)
    // a known word whose saying has faded
    const [easy] = PRACTISED_AT_START
    b.cards[easy] = {
      ...newCard(now - 30 * DAY),
      leer: { s: 40, t: now - DAY },
      decir: { s: 1, t: now - 5 * DAY },
      n: 3,
    }
    const p = plan(b, now)
    const ids = p.steps[0].ids ?? []
    expect(ids).toHaveLength(8)
    expect(ids.slice(0, 3).sort()).toEqual(fresh.map((w) => w.id).sort())
    expect(ids[3]).toBe(easy)
    for (const id of ids.slice(4)) expect(b.cards[id]?.z).toBe(1)
  })

  it('meets fewer new words the further behind, but one while the learning keeps up', () => {
    const news = (b: Bank) =>
      plan(b, now).steps.find((s) => s.k === 'new')?.ids?.length ?? 0
    const b = withStart(emptyBank(), now - DAY)
    const rest = unmet(b)
    const behind = (n: number) => {
      const x = { ...b, cards: { ...b.cards } }
      for (const w of rest.slice(0, n)) x.cards[w.id] = newCard(now - DAY)
      return x
    }
    expect(news(behind(0))).toBe(4)
    expect(news(behind(12))).toBe(4)
    expect(news(behind(16))).toBe(3)
    expect(news(behind(24))).toBe(1)
    expect(news(behind(28))).toBe(0)
    // ninety known words whose saying has faded hold the new ones back to
    // one a day, never to none
    const old = { ...b, cards: { ...b.cards } }
    for (const w of rest.slice(0, 90))
      old.cards[w.id] = {
        ...newCard(now - 30 * DAY),
        leer: { s: 40, t: now - DAY },
        decir: { s: 1, t: now - 5 * DAY },
        n: 3,
      }
    expect(news(old)).toBe(1)
  })

  it('hears the words answered, once there are enough of them', () => {
    const b = withStart(emptyBank(), now)
    expect(toHear(b, now).every((w) => b.cards[w.id]?.z)).toBe(true)
    for (const w of unmet(b).slice(0, 8)) b.cards[w.id] = newCard(now - DAY)
    expect(toHear(b, now)).toHaveLength(4)
    expect(toHear(b, now).some((w) => b.cards[w.id]?.z)).toBe(false)
  })

  it('says a long repetition takes longer', () => {
    expect(minutesFor({ k: 'review', ids: Array<string>(8).fill('a') })).toBe(3)
    expect(minutesFor({ k: 'review', ids: Array<string>(16).fill('a') })).toBe(
      5,
    )
    expect(minutesFor({ k: 'listen' })).toBe(1)
  })

  it('waits for words that make clues before the crossword, the ring and the chain', () => {
    // The first lesson is greetings, which make no clues
    const b = emptyBank()
    for (const w of WORDS.slice(0, 25)) b.cards[w.id] = newCard(now)
    const clues = clueCount(b)
    expect(clues).toBeLessThan(12)
    const games = DAILY_GAMES.filter((g) => ready(g, 25, clues))
    expect(games).toEqual(DAILY_GAMES.filter((g) => !NEEDS[g]))
    for (const w of WORDS.slice(0, 60)) b.cards[w.id] = newCard(now)
    // The chain waits for words enough to make a chain of eight
    expect(DAILY_GAMES.filter((g) => !ready(g, 60, clueCount(b)))).toEqual([
      'cadena',
    ])
    for (const w of WORDS.slice(0, 260)) b.cards[w.id] = newCard(now)
    expect(DAILY_GAMES.every((g) => ready(g, 260, clueCount(b)))).toBe(true)
  })

  it('keeps the bar, the numbers and the taxi from one who began with no words', () => {
    const b = emptyBank()
    for (const w of WORDS.slice(0, 20)) b.cards[w.id] = newCard(now)
    for (let d = 0; d < 2 * DAILY_GAMES.length; d++)
      for (const s of plan(b, now + d * DAY).steps)
        expect(['tapas', 'numeros', 'taxi']).not.toContain(s.arg)
  })

  it('gives every game its turn, on the days between the chapters too', () => {
    const b = emptyBank()
    for (const w of WORDS.slice(0, 300)) b.cards[w.id] = newCard(now)
    const seen = new Set<string>()
    let stories = 0
    for (let d = 0; d < 2 * DAILY_GAMES.length; d++) {
      const p = plan(b, now + d * DAY)
      if (p.steps.some((s) => s.k === 'story')) stories++
      for (const s of p.steps) if (s.k === 'game' && s.arg) seen.add(s.arg)
    }
    expect(stories).toBe(DAILY_GAMES.length)
    expect([...seen].sort()).toEqual([...DAILY_GAMES].sort())
  })
})

describe('the themes', () => {
  const theme = (id: string, t = now) => ({
    ...emptyBank(),
    theme: { on: [{ id, p: 1 as const }], t },
  })

  it('has today’s chapter meet its words before the rest', () => {
    const p = plan(theme('mancha'), now)
    const fresh = p.steps.find((s) => s.k === 'new')?.ids ?? []
    expect(fresh).toHaveLength(5)
    for (const id of fresh) expect(WORD[id]?.lesson).toBe('mancha')
    expect(chapterLine(p)).toContain('fra «Don Quijotes ord»')
    // without one, in lesson order
    const plain = plan(emptyBank(), now).steps[0].ids ?? []
    expect(WORD[plain[0]]?.lesson).toBe(WORDS[0].lesson)
    expect(chapterLine(plan(emptyBank(), now))).not.toContain('fra «')
  })

  it('goes on in lesson order once its words are all met', () => {
    const b = theme('mancha')
    for (const w of WORDS.filter((x) => x.lesson === 'mancha'))
      b.cards[w.id] = known(now - DAY)
    const fresh = plan(b, now).steps.find((s) => s.k === 'new')?.ids ?? []
    expect(fresh.length).toBeGreaterThan(0)
    for (const id of fresh) expect(WORD[id]?.lesson).not.toBe('mancha')
  })

  it('takes over today’s new words if none of them is begun', () => {
    const p = plan(emptyBank(), now)
    const b = theme('suenos')
    const q = retheme(p, b)
    const fresh = q.steps.find((s) => s.k === 'new')?.ids ?? []
    expect(fresh).toHaveLength(5)
    for (const id of fresh) expect(WORD[id]?.lesson).toBe('suenos')
    // a step begun keeps its words
    const begun = {
      ...p,
      steps: p.steps.map((s) =>
        s.k === 'new' ? { ...s, got: [`${s.ids?.[0]} met`] } : s,
      ),
    }
    expect(retheme(begun, b)).toEqual(begun)
  })

  it('are the choice made last when two banks are merged', () => {
    const a = theme('mancha', now)
    const both = [
      { id: 'suenos', p: 2 as const },
      { id: 'mancha', p: 1 as const },
    ]
    const b = { ...emptyBank(), theme: { on: both, t: now + 1000 } }
    expect(merge(a, b).theme.on).toEqual(both)
    expect(merge(b, a).theme.on).toEqual(both)
    // leaving them all is a choice too
    const none = { ...emptyBank(), theme: { on: [], t: now + 2000 } }
    expect(merge(none, b).theme.on).toEqual([])
    // a bank saved before themes has none, and one saved before
    // priorities has those it chose at 1
    const old: Partial<Bank> = { cards: {} }
    expect(merge(old, emptyBank()).theme).toEqual({ on: [], t: 0 })
    expect(merge(old, a).theme.on).toEqual([{ id: 'mancha', p: 1 }])
    const one = { theme: { id: 'tapas', t: now } } as unknown as Partial<Bank>
    expect(merge(one, emptyBank()).theme).toEqual({
      on: [{ id: 'tapas', p: 1 }],
      t: now,
    })
    const ids = {
      theme: { ids: ['tapas', 'mancha'], t: now },
    } as unknown as Partial<Bank>
    expect(merge(ids, emptyBank()).theme.on).toEqual([
      { id: 'tapas', p: 1 },
      { id: 'mancha', p: 1 },
    ])
  })

  it('give today’s new words from each chosen theme in turn', () => {
    const on = [
      { id: 'mancha', p: 1 as const },
      { id: 'suenos', p: 1 as const },
    ]
    const b = { ...emptyBank(), theme: { on, t: now } }
    const fresh = plan(b, now).steps.find((s) => s.k === 'new')?.ids ?? []
    expect(fresh).toHaveLength(5)
    const lessons = fresh.map((id) => WORD[id]?.lesson)
    expect(lessons).toEqual(['mancha', 'suenos', 'mancha', 'suenos', 'mancha'])
    // all of theirs before any other
    const chosen = toMeet(b).map((w) => ['mancha', 'suenos'].includes(w.lesson))
    expect(chosen.indexOf(false)).toBe(chosen.lastIndexOf(true) + 1)
  })

  it('take as many words a round from a theme as its priority', () => {
    const on = [
      { id: 'mancha', p: 1 as const },
      { id: 'suenos', p: 3 as const },
    ]
    const b = { ...emptyBank(), theme: { on, t: now } }
    const lessons = toMeet(b)
      .slice(0, 8)
      .map((w) => w.lesson)
    expect(lessons).toEqual([
      'mancha',
      'suenos',
      'suenos',
      'suenos',
      'mancha',
      'suenos',
      'suenos',
      'suenos',
    ])
  })
})

describe('how the words stand', () => {
  it('counts the starting point by how it is read, and none of it fading', () => {
    const b = withStart(emptyBank(), now)
    const m = memory(b, now + 3 * DAY)
    expect(m.due).toBe(0)
    expect(m.known + m.learning).toBe(WORDS.filter((w) => b.cards[w.id]).length)
    expect(m.waiting).toBe(TAUGHT.filter((w) => !b.cards[w.id]).length)
    expect(fadingWords(b, now + 3 * DAY)).toEqual([])
  })

  it('counts a word answered as fading once it falls, and soon before', () => {
    const b = withStart(emptyBank(), now)
    const gato = answerCard(newCard(now), ['leer', 'decir'], true, now)
    b.cards['el gato'] = gato
    // recall reaches FADING after 9s(1/FADING − 1) days
    const falls = 9 * gato.decir.s * (1 / FADING - 1) * DAY
    expect(memory(b, now + falls - DAY / 2).tomorrow).toBe(1)
    expect(memory(b, now + falls - DAY / 2).due).toBe(0)
    const m = memory(b, now + falls + 1000)
    expect(m.due).toBe(1)
    // still counted among the known or the learnt, as one of them to practise
    expect(m.knownDue + m.learningDue).toBe(1)
    expect(m.known + m.learning).toBe(WORDS.filter((w) => b.cards[w.id]).length)
    expect(fadingWords(b, now + falls + 1000).map((w) => w.id)).toEqual([
      'el gato',
    ])
    // but not while just seen
    const seen = { ...b, cards: { ...b.cards } }
    seen.cards['el gato'] = { ...gato, t: now + falls }
    expect(fadingWords(seen, now + falls + 1000)).toEqual([])
  })
})

describe('memory, after FSRS', () => {
  const H = DAY / 24

  it('grows a hard link more slowly, and never shortens it on a right answer', async () => {
    const { ease, nextD } = await import('../src/app/lib/bank')
    const m = { s: 4, t: 0 }
    const easy = answer({ ...m, d: 2 }, true, 4 * DAY)
    const hard = answer({ ...m, d: 9 }, true, 4 * DAY)
    expect(easy.s).toBeGreaterThan(hard.s)
    expect(hard.s).toBeGreaterThan(m.s)
    expect(answer({ ...m, d: 10 }, true, H, 0.2).s).toBeGreaterThanOrEqual(m.s)
    expect(ease(5)).toBe(1)
    let d = 5
    for (let i = 0; i < 100; i++) d = nextD(d, i % 5 !== 0, 0.6)
    expect(d).toBeGreaterThan(4)
    expect(d).toBeLessThan(6)
  })

  it('keeps more of a link held long after a miss, and shows the Norwegian until it is right again', () => {
    const long = answer({ s: 60, t: 0 }, false, 60 * DAY)
    const short = answer({ s: 3, t: 0 }, false, 3 * DAY)
    expect(long.s).toBeGreaterThan(2)
    expect(long.s).toBeLessThan(60)
    expect(short.s).toBeLessThan(long.s)
    expect(long.f).toBe(1)
    expect(long.l).toBe(1)
    const c = { ...newCard(0, 60), leer: long }
    expect(level(c, 60 * DAY)).toBe(1)
    const again = answerCard(c, ['leer'], true, 61 * DAY)
    expect(again.leer.f).toBeUndefined()
    expect(level(again, 61 * DAY)).toBe(2)
    expect(answer({ s: 60, t: 0 }, false, DAY, 0.3).l).toBeUndefined()
  })

  it('marks words missed again and again once known', async () => {
    const { slipping, LEECH } = await import('../src/app/lib/bank')
    let c = newCard(0, 10)
    for (let i = 0; i < LEECH; i++) {
      expect(slipping(c)).toBe(false)
      c = answerCard(c, ['leer'], false, (i * 20 + 1) * DAY)
      for (let j = 1; j <= 6; j++)
        c = answerCard(c, ['leer'], true, (i * 20 + 1 + j * 3) * DAY)
    }
    expect(slipping(c)).toBe(true)
  })

  it('weighs a right pick by how many it was picked from', async () => {
    const { luck } = await import('../src/app/lib/bank')
    expect(luck(0.6, true, 4)).toBeCloseTo(0.6)
    expect(luck(0.6, true, 2)).toBeCloseTo(0.4)
    expect(luck(0.6, false, 2)).toBe(0.6)
    expect(luck(1, true)).toBe(1)
  })

  it('logs answers with the chance they were given, merged the same either way', async () => {
    const { LOG } = await import('../src/app/lib/bank')
    let c = newCard(0, 2)
    for (let i = 1; i <= 12; i++)
      c = answerCard(c, ['leer'], i % 3 > 0, i * DAY, 0.6)
    expect(c.log).toHaveLength(LOG)
    const [min, how, w, s, r] = c.log!.at(-1)!
    expect(min).toBe(Math.round((12 * DAY) / 60_000))
    expect(how).toBe('leer')
    expect(w).toBe(-6)
    expect(s).toBeGreaterThan(0)
    expect(r).toBeLessThanOrEqual(100)
    const a = answerCard(c, ['decir'], true, 13 * DAY)
    const b = answerCard(c, ['leer'], true, 14 * DAY)
    const ab = merge({ cards: { x: a } }, { cards: { x: b } }).cards.x!
    const ba = merge({ cards: { x: b } }, { cards: { x: a } }).cards.x!
    expect(ab.log).toEqual(ba.log)
    expect(ab.log!.slice(-2).map((e) => e[1])).toEqual(['decir', 'leer'])
  })

  it('leaves starting words and old links alone until answered', () => {
    const old = { ...newCard(0, 5), z: 1 as const }
    const m = merge({ cards: { x: old } }, emptyBank())
    expect(m.cards.x).toEqual(old)
    expect(answerCard(old, ['leer'], true, DAY).leer.d).toBeDefined()
  })
})

describe('the day', () => {
  // (on the clock the tests run by)
  const at = (h: number, min = 0, day = 10) =>
    new Date(2026, 10, day, h, min).getTime()

  it('turns at three in the night', () => {
    expect(dayKey(at(23, 59))).toBe('2026-11-10')
    expect(dayKey(at(2, 59, 11))).toBe('2026-11-10')
    expect(dayKey(at(3, 0, 11))).toBe('2026-11-11')
    expect(dayNumber(at(2, 59, 11))).toBe(dayNumber(at(12)))
    expect(dayNumber(at(3, 0, 11))).toBe(dayNumber(at(12)) + 1)
  })

  it('counts days in a row by the calendar, over months and summer time', () => {
    const b = emptyBank()
    // 27 to 29 March 2027, over the change to summer time, and on to April
    for (const d of [
      '2027-03-27',
      '2027-03-28',
      '2027-03-29',
      '2027-03-30',
      '2027-03-31',
      '2027-04-01',
    ])
      b.days[d] = 3
    expect(streak(b, new Date(2027, 3, 1, 12).getTime())).toBe(6)
    expect(streak(b, new Date(2027, 2, 29, 3, 30).getTime())).toBe(3)
    // none yet today: up to yesterday
    expect(streak(b, new Date(2027, 3, 2, 9).getTime())).toBe(6)
    expect(streak(b, new Date(2027, 3, 3, 9).getTime())).toBe(0)
  })
})

describe('two banks meeting at sign-in', () => {
  const noon = Date.UTC(2026, 10, 10, 12)
  const practised = (ids: Array<string>, at: number) => {
    const b = withStart(emptyBank(), at)
    for (const id of ids)
      b.cards[id] = answerCard(b.cards[id], ['leer'], true, at)
    return b
  }
  const hers = practised(['hola', 'gracias'], noon - 5 * DAY)
  const his = practised(['hola', 'adiós'], noon - 3 * DAY - 1234)
  const fresh = withStart(emptyBank(), noon)

  it('asks when both hold answers that were never joined', () => {
    expect(strangers(hers, his, null, 'son@example.com')).toBe(true)
  })

  it('does not ask when either side has no answers and no owner', () => {
    expect(strangers(fresh, his, null, 'son@example.com')).toBe(false)
    expect(strangers(hers, fresh, null, 'mor@example.com')).toBe(false)
    expect(strangers(hers, {}, null, 'mor@example.com')).toBe(false)
  })

  it('does not ask for banks joined before', () => {
    const both = merge(hers, his)
    expect(akin(both, hers)).toBe(true)
    expect(strangers(both, hers, null, 'mor@example.com')).toBe(false)
    expect(akin(hers, his)).toBe(false)
  })

  it('asks when the bank here belongs to another account, even an empty one', () => {
    expect(strangers(hers, fresh, 'mor@example.com', 'son@example.com')).toBe(
      true,
    )
    expect(strangers(hers, his, 'mor@example.com', 'mor@example.com')).toBe(
      false,
    )
  })

  it("counts the starting point as nobody's", () => {
    expect(akin(fresh, withStart(emptyBank(), noon))).toBe(false)
  })
})
