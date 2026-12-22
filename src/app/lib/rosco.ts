import { WORDS, isClue } from '../data/words.ts'
import { due } from './bank.ts'
import { letters } from './spanish.ts'
import type { Word } from '../data/words.ts'
import type { Bank } from './bank.ts'

// El rosco, after the ring of letters in the TV quiz Pasapalabra: a word
// for each letter, starting with it or else holding it, from a clue in
// Norwegian. Words met are asked first, those that need saying most.

export const ALPHABET = [...'ABCDEFGHIJLMNÑOPQRSTUVXYZ']

export interface Clue {
  letter: string
  // The word starts with the letter, or only has it in it
  starts: boolean
  word: Word
  answer: string
}

const usable = (w: Word) => isClue(w) && letters(w.bare).length >= 3

// The ring for a round: met words, those whose saying has faded most
// first, at most one per letter; letters no word met has are left out
export function ring(
  bank: Bank,
  now: number,
  random: () => number = Math.random,
): Array<Clue> {
  const met = due(bank, now, WORDS, 'decir')
    .map((d) => ({ w: d.w, k: d.r + random() * 0.3 }))
    .sort((a, b) => a.k - b.k)
    .map((d) => d.w)
    .filter(usable)
  const used = new Set<string>()
  const out: Array<Clue> = []
  for (const letter of ALPHABET) {
    const take = (starts: boolean) =>
      met.find((w) => {
        const a = letters(w.bare)
        return (
          !used.has(a) && (starts ? a.startsWith(letter) : a.includes(letter))
        )
      })
    const first = take(true)
    const word = first ?? take(false)
    if (!word) continue
    const answer = letters(word.bare)
    used.add(answer)
    out.push({ letter, starts: !!first, word, answer })
  }
  return out
}

// A typed answer for a clue: the letters only, accents left off
export const isRight = (typed: string, clue: Clue) =>
  letters(typed) === clue.answer

// --- The round ---

// The seconds the clock gives each letter, for who wants one
export const PER_LETTER = 9
// Under this many seconds left, she says so
export const HURRY = 20

// A letter left for the next time round comes back with help: the first
// letter of the word the ring does not give already, and one more for each
// time it has been passed since, never the last
export const helpFor = (clue: Clue, passes: number) =>
  passes
    ? clue.answer.slice(
        0,
        Math.min(passes + (clue.starts ? 1 : 0), clue.answer.length - 1),
      )
    : ''

// How much a right answer says of the word (lib/bank.ts): less for each
// letter given
export const weightFor = (passes: number) => Math.max(0.3, 1 - passes * 0.25)

// --- Marisol, who presents it ---

// What she says as a round goes, each with its Norwegian, shown small
// under it in her speech bubble. She speaks to whoever plays, man or woman.
export const LINES = {
  hello: [{ es: '¡Empezamos el rosco!', no: 'Da begynner vi!' }],
  right: [
    { es: '¡Correcto!', no: 'Riktig!' },
    { es: '¡Eso es!', no: 'Nettopp!' },
    { es: '¡Exacto!', no: 'Akkurat!' },
    { es: '¡Perfecto!', no: 'Perfekt!' },
  ],
  // Three in a row, and five, and every fifth after
  streak: [
    { es: '¡Qué buena racha!', no: 'For en god rekke!' },
    { es: '¡Imparable!', no: 'Ikke til å stoppe!' },
  ],
  wrong: [
    { es: 'No, lo siento.', no: 'Nei, dessverre.' },
    { es: '¡Ay, casi!', no: 'Å, nesten!' },
    { es: 'No era esa.', no: 'Det var ikke det.' },
  ],
  pass: [
    { es: 'Pasapalabra.', no: 'Vi går videre.' },
    { es: 'Vale, seguimos.', no: 'Greit, vi fortsetter.' },
  ],
  lap: [{ es: '¡Otra vuelta!', no: 'En runde til!' }],
  hurry: [{ es: '¡Rápido, queda poco!', no: 'Fort, det er lite tid igjen!' }],
  time: [{ es: '¡Tiempo! Se acabó.', no: 'Tiden er ute!' }],
  full: [
    { es: '¡Rosco completo! ¡Enhorabuena!', no: 'Hele ringen! Gratulerer!' },
  ],
  end: [{ es: '¡Un aplauso! Hasta la próxima.', no: 'Applaus! På gjensyn.' }],
} as const
export type LineKind = keyof typeof LINES

// The letters' names, as they are said
const NAMES = [
  ...['a', 'be', 'ce', 'de', 'e', 'efe', 'ge', 'hache', 'i', 'jota', 'ele'],
  ...['eme', 'ene', 'eñe', 'o', 'pe', 'cu', 'erre', 'ese', 'te', 'u', 'uve'],
  ...['equis', 'i griega', 'zeta'],
]
export const nameOf = (letter: string) => NAMES[ALPHABET.indexOf(letter)]

// How she asks for a letter, as on the television
export const asks = (letter: string, starts: boolean) =>
  `${starts ? 'Con la' : 'Contiene la'} ${nameOf(letter)}.`

// The line for a run of right answers, or none
export const streakLine = (n: number) =>
  n === 3 ? LINES.streak[0] : n >= 5 && n % 5 === 0 ? LINES.streak[1] : null

// Everything she says, for her recordings (lib/spoken.ts)
export const SAID: Array<string> = [
  ...Object.values(LINES).flatMap((ls) => ls.map((l) => l.es)),
  ...ALPHABET.flatMap((l) => [asks(l, true), asks(l, false)]),
]
