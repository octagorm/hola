import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  answerCard,
  dayKey,
  emptyBank,
  known,
  level,
  luck,
  merge,
  newCard,
  room,
  setCap,
  stable,
  startAt,
  withStart,
} from './bank'
import { retheme, todays } from './today'
import { retoPlayed } from './reto'
import { keep } from './colecciones'
import { canHear, setVoice } from './speech'
import { setEffects } from './sound'
import type { ReactNode } from 'react'
import type { Bank, Level, Link, Path, ThemeChoice } from './bank'
import type { StartLevel } from '../data/start'

// The word bank and the settings as React state, for every game at once,
// both kept in this browser's localStorage. Nothing leaves the browser; a
// backup file moves it to another (games/ajustes.tsx).

export interface Settings {
  // The Spanish voice, by its voiceURI; '' lets the page choose
  voice: string
  rate: number
  // Say a word as it comes up
  autoplay: boolean
  // Count a typed answer as right without its accents
  lenient: boolean
  effects: boolean
  // New words a day, when not many are fading
  perDay: number
  // How many words are learnt at a time (CAPS in lib/bank.ts)
  cap: number
  // The size of the pages around the games, a step of SIZES: the page is
  // made larger, as when a browser zooms, for reading without glasses
  // (index.tsx; a game is laid out to fit its screen, and stays as it is)
  size: number
  // The size of the text in the library's reader, a step of TEXT_SIZES
  textSize: number
  // The Norwegian over the words in the library's texts: none, the lines as
  // close as in a book; over the words not known yet; or over every word,
  // faint over those known
  gloss: 'none' | 'new' | 'all'
  // The library's texts a page at a time, turned sideways, as in a book
  paged: boolean
  // How wide the library's text may be, a step of TEXT_WIDTHS
  textWidth: number
  // A daily reminder to do Dagens økt (lib/reminder.ts), at 'HH:MM'
  remind: boolean
  remindAt: string
}

// The library's text sizes, in pixels
export const TEXT_SIZES = [20, 23, 26, 30, 34]

// How wide the library's text may be, whatever its size
export const TEXT_WIDTHS = [
  { name: 'Smal', px: 560 },
  { name: 'Middels', px: 700 },
  { name: 'Bred', px: 900 },
]

export const DEFAULTS: Settings = {
  voice: '',
  rate: 1,
  autoplay: true,
  lenient: true,
  effects: true,
  perDay: 4,
  cap: 50,
  size: 0,
  textSize: 1,
  gloss: 'new',
  paged: true,
  textWidth: 0,
  remind: false,
  remindAt: '18:00',
}

// How much larger a page is drawn, by the setting `size`
export const SIZES = [1, 1.15, 1.3]
export const SIZE_NAMES = ['Vanlig', 'Stor', 'Større']

const BANK_KEY = 'hola:bank:v1'
const SETTINGS_KEY = 'hola:settings:v1'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

// Another tab has put a different bank in place (swapBank): this one
// writes nothing more and loads again
let frozen = false

// (only when it changes: each write tells the other tabs, and they answer)
function save(key: string, value: unknown) {
  if (frozen) return
  try {
    const text = stable(value)
    if (localStorage.getItem(key) !== text) localStorage.setItem(key, text)
  } catch {
    // private mode, or full
  }
}

// Whose bank this browser holds: the account it was last joined with
// (lib/account.tsx), and a bank set aside while somebody else is signed in
const OWNER_KEY = 'hola:owner:v1'
const ASIDE_KEY = 'hola:aside:v1'
const SWAP_KEY = 'hola:swap:v1'

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // private mode, or full
  }
}

export const owner = () => read(OWNER_KEY)
export const setOwner = (email: string | null) => write(OWNER_KEY, email)

export interface Aside {
  bank: Partial<Bank>
  owner: string | null
}

export function aside(): Aside | null {
  try {
    const raw = read(ASIDE_KEY)
    return raw ? (JSON.parse(raw) as Aside) : null
  } catch {
    return null
  }
}

export const setAside = (a: Aside | null) =>
  write(ASIDE_KEY, a && JSON.stringify(a))

interface Store {
  bank: Bank
  settings: Settings
  setSettings: (s: Partial<Settings>) => void
  levelOf: (id: string) => Level
  // An answer about a word: right or not, how much it says (lib/bank.ts),
  // and which of the word's links it tested
  record: (
    id: string,
    right: boolean,
    weight: number,
    links: Link | Array<Link>,
    // how many a right answer was picked from, if any (luck)
    choices?: number,
  ) => void
  // Words met for the first time
  meet: (ids: Array<string>) => void
  // Words a game came upon, met only while there is room for new ones
  // (room in lib/bank.ts)
  offer: (ids: Array<string>) => void
  // A word met but not answered yet, put back to be met later («Utsett til senere»)
  putOff: (id: string) => void
  // Words the player already knows
  know: (ids: Array<string>) => void
  forget: (ids: Array<string>) => void
  points: (n: number) => void
  setBest: (game: string, score: number) => void
  setPalabra: (day: string, guesses: number) => void
  setRead: (chapter: string, right: number) => void
  // How far a text in the library is read: up to paragraph `p`, and
  // whether to its end
  setPlace: (text: string, p: number, done?: boolean, w?: number) => void
  // A game or a chapter played to its end: a step of Today's chapter that
  // was waiting for it is done, and one of the week's challenge, if the
  // score is what it asks (lib/reto.ts)
  played: (id: string, score?: number) => void
  setPath: (f: (p: Path | null) => Path | null) => void
  // A lesson chosen as a theme with a priority, or no longer (0): today's
  // chapter meets the chosen themes' words first, from today's new words
  // on if none of them is begun
  chooseTheme: (lesson: string, p: 0 | ThemeChoice['p']) => void
  // A day's chapter finished, with points for it; only once a day
  finishDay: (day: string, bonus?: number) => void
  // A bank read in from a backup, merged with this one
  absorb: (b: Partial<Bank>) => void
  // Another bank in place of this one, not merged with it
  swapBank: (b: Partial<Bank>) => void
  // Another starting point, for the words never answered
  chooseStart: (l: StartLevel) => void
  // A notice put away, on every device
  markSeen: (key: string) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside BankProvider')
  return s
}

// A change to the bank, made so that a lesson finished before it stays
// finished after it (keep, in lib/colecciones.ts)
const keeping = (change: (b: Bank) => Bank) => (b: Bank) => {
  const now = Date.now()
  const was = keep(b, now)
  const next = change(was)
  return next === was ? was : keep(next, now)
}

export function BankProvider({ children }: { children: ReactNode }) {
  // (merged with nothing, so a bank kept by an older page is read as now,
  // and given the starting point if it has not had it)
  const [bank, setRaw] = useState<Bank>(() =>
    withStart(merge(load(BANK_KEY, emptyBank()), emptyBank()), Date.now()),
  )
  // Every change to the bank goes through keeping
  const setBank = useCallback(
    (change: (b: Bank) => Bank) => setRaw(keeping(change)),
    [],
  )
  const [settings, setAll] = useState<Settings>(() => {
    const s = load(SETTINGS_KEY, DEFAULTS)
    setCap(s.cap)
    return s
  })

  useEffect(() => save(BANK_KEY, bank), [bank])
  useEffect(() => {
    save(SETTINGS_KEY, settings)
    setVoice(settings.voice, settings.rate)
    setEffects(settings.effects)
    setCap(settings.cap)
  }, [settings])

  // Another tab's changes, so two tabs do not undo each other
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SWAP_KEY && e.newValue) {
        frozen = true
        location.reload()
      }
      if (frozen || e.key !== BANK_KEY || !e.newValue) return
      try {
        const other = JSON.parse(e.newValue) as Partial<Bank>
        // Nothing new keeps the bank as it is, or the tabs would answer each
        // other for ever
        setBank((b) => {
          const both = merge(b, other)
          return stable(both) === stable(b) ? b : both
        })
      } catch {
        // not ours to read
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const today = () => dayKey(Date.now())

  const record = useCallback(
    (
      id: string,
      right: boolean,
      weight: number,
      links: Link | Array<Link>,
      choices?: number,
    ) =>
      setBank((b) => {
        const now = Date.now()
        const cards = {
          ...b.cards,
          [id]: answerCard(
            b.cards[id],
            typeof links === 'string' ? [links] : links,
            right,
            now,
            luck(weight, right, choices),
          ),
        }
        const days = right
          ? { ...b.days, [today()]: (b.days[today()] ?? 0) + 1 }
          : b.days
        return { ...b, cards, days }
      }),
    [],
  )

  const meet = useCallback(
    (ids: Array<string>) =>
      setBank((b) => {
        const fresh = ids.filter((id) => !b.cards[id])
        if (!fresh.length) return b
        const now = Date.now()
        const cards = { ...b.cards }
        for (const id of fresh) cards[id] = newCard(now)
        return { ...b, cards }
      }),
    [],
  )

  const offer = useCallback(
    (ids: Array<string>) =>
      setBank((b) => {
        const now = Date.now()
        const fresh = ids.filter((id) => !b.cards[id]).slice(0, room(b, now))
        if (!fresh.length) return b
        const cards = { ...b.cards }
        for (const id of fresh) cards[id] = newCard(now)
        return { ...b, cards }
      }),
    [],
  )

  const putOff = useCallback(
    (id: string) =>
      setBank((b) => {
        const cards = { ...b.cards }
        delete cards[id]
        return { ...b, cards, later: { ...b.later, [id]: Date.now() } }
      }),
    [],
  )

  const know = useCallback(
    (ids: Array<string>) =>
      setBank((b) => {
        const now = Date.now()
        const cards = { ...b.cards }
        for (const id of ids)
          if (level(cards[id], now) < 2) cards[id] = known(now)
        return { ...b, cards }
      }),
    [],
  )

  const forget = useCallback(
    (ids: Array<string>) =>
      setBank((b) => {
        const cards = { ...b.cards }
        for (const id of ids) delete cards[id]
        return { ...b, cards }
      }),
    [],
  )

  const points = useCallback(
    (n: number) =>
      setBank((b) => ({
        ...b,
        days: { ...b.days, [today()]: (b.days[today()] ?? 0) + n },
      })),
    [],
  )

  const setBest = useCallback(
    (game: string, score: number) =>
      setBank((b) =>
        score > (b.best[game] ?? 0)
          ? { ...b, best: { ...b.best, [game]: score } }
          : b,
      ),
    [],
  )

  const setPalabra = useCallback(
    (day: string, guesses: number) =>
      setBank((b) =>
        b.palabra[day] !== undefined
          ? b
          : { ...b, palabra: { ...b.palabra, [day]: guesses } },
      ),
    [],
  )

  const setRead = useCallback(
    (chapter: string, right: number) =>
      setBank((b) => ({
        ...b,
        read: { ...b.read, [chapter]: Math.max(b.read[chapter] ?? 0, right) },
      })),
    [],
  )

  const setPlace = useCallback(
    (text: string, p: number, done = false, w = 0) =>
      setBank((b) => {
        const was = b.place[text]
        if (was && was.p === p && (was.w ?? 0) === w && (!done || was.done))
          return b
        const now = Date.now()
        const end = was?.done ?? (done ? now : undefined)
        return {
          ...b,
          place: {
            ...b.place,
            [text]: {
              p,
              t: now,
              ...(w ? { w } : {}),
              ...(end ? { done: end } : {}),
            },
          },
        }
      }),
    [],
  )

  const played = useCallback(
    (id: string, score = 0) =>
      setBank((was) => {
        const b = retoPlayed(was, id, score, Date.now(), canHear() !== false)
        // (as todays gives it, a game since taken away put right)
        const p = todays(b, Date.now())
        if (!p) return b
        const i = p.steps.findIndex(
          (s) => (s.k === 'game' || s.k === 'story') && s.arg === id && !s.done,
        )
        if (i < 0) return b
        const steps = p.steps.map((s, j) =>
          j === i ? { ...s, done: Date.now() } : s,
        )
        return { ...b, path: { ...p, steps } }
      }),
    [],
  )

  const setPath = useCallback(
    (f: (p: Path | null) => Path | null) =>
      setBank((b) => {
        const path = f(b.path)
        return path === b.path ? b : { ...b, path }
      }),
    [],
  )

  const chooseTheme = useCallback(
    (lesson: string, p: 0 | ThemeChoice['p']) =>
      setBank((b) => {
        const was = b.theme.on
        const on = !p
          ? was.filter((x) => x.id !== lesson)
          : was.some((x) => x.id === lesson)
            ? was.map((x) => (x.id === lesson ? { id: lesson, p } : x))
            : [...was, { id: lesson, p }]
        const next = { ...b, theme: { on, t: Date.now() } }
        const path = next.path
        return path && path.d === today()
          ? { ...next, path: retheme(path, next) }
          : next
      }),
    [],
  )

  const finishDay = useCallback(
    (day: string, bonus = 0) =>
      setBank((b) =>
        b.daily[day]
          ? b
          : {
              ...b,
              daily: { ...b.daily, [day]: 1 },
              days: { ...b.days, [day]: (b.days[day] ?? 0) + bonus },
            },
      ),
    [],
  )

  const absorb = useCallback(
    (other: Partial<Bank>) => setBank((b) => merge(b, other)),
    [],
  )

  const swapBank = useCallback((other: Partial<Bank>) => {
    const now = Date.now()
    const next = withStart(merge(other, emptyBank()), now)
    // Told to the other tabs first, so that none merges its own back in
    write(SWAP_KEY, String(now))
    write(BANK_KEY, stable(next))
    setRaw(next)
  }, [])

  const chooseStart = useCallback(
    (l: StartLevel) => setBank((b) => startAt(b, l, Date.now())),
    [],
  )

  const markSeen = useCallback(
    (key: string) =>
      setBank((b) => ({ ...b, seen: { ...b.seen, [key]: Date.now() } })),
    [],
  )

  const reset = useCallback(
    () => setBank(() => withStart(emptyBank(), Date.now())),
    [],
  )

  const setSettings = useCallback(
    (s: Partial<Settings>) => setAll((old) => ({ ...old, ...s })),
    [],
  )

  const value = useMemo<Store>(
    () => ({
      bank,
      settings,
      setSettings,
      levelOf: (id) => level(bank.cards[id], Date.now()),
      record,
      meet,
      offer,
      putOff,
      know,
      forget,
      points,
      setBest,
      setPalabra,
      setRead,
      setPlace,
      played,
      setPath,
      chooseTheme,
      finishDay,
      absorb,
      swapBank,
      chooseStart,
      markSeen,
      reset,
    }),
    [
      bank,
      settings,
      setSettings,
      record,
      meet,
      offer,
      putOff,
      know,
      forget,
      points,
      setBest,
      setPalabra,
      setRead,
      setPlace,
      played,
      setPath,
      chooseTheme,
      finishDay,
      absorb,
      swapBank,
      chooseStart,
      markSeen,
      reset,
    ],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
