import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useStore } from './lib/store'
import { todays } from './lib/today'
import { STORY } from './data/stories'

// A game or a chapter opened from today's chapter knows it: its way back
// leads there, and its end has a way on.

// Whether this page is a step of today's chapter, and if it is done
export function useInToday(
  page: string,
  arg?: string,
): { step: boolean; done: boolean } {
  const { bank } = useStore()
  const p = todays(bank, Date.now())
  const s = p?.steps.find((x) =>
    STORY[page]
      ? x.k === 'story' && x.arg === arg
      : x.k === 'game' && x.arg === page,
  )
  return { step: !!s, done: !!s?.done }
}

// The page shown before this one, by its hash, or null where the visit
// began here
let before: string | null = null
if (typeof window !== 'undefined')
  window.addEventListener('hashchange', (e) => {
    before = new URL(e.oldURL).hash
  })

// Where the page's back button leads: today's chapter, if it is a step of
// it and was not opened from the home page's own list
export function useBack(page: string, arg?: string): string {
  const { step } = useInToday(page, arg)
  const [from] = useState(before)
  return step && from !== '' && from !== '#' ? '#hoy' : '#'
}

// The way on to the rest of today's chapter, once this step of it is done
export function TodayNext({
  page,
  arg,
  className = 'q-btn',
}: {
  page: string
  arg?: string
  className?: string
}) {
  const { step, done } = useInToday(page, arg)
  if (!step || !done) return null
  return (
    <a className={className} href="#hoy">
      Videre i dagens økt <ArrowRight />
    </a>
  )
}
