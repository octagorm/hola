import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from 'convex/react'
import { ArrowRight } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAccount } from './lib/account'
import { CLOUD } from './lib/cloud'

// A card at the top of one player's home page (convex/tarjeta.ts says whose
// and from when). What it says is fetched from the address it is given, and
// so is what it opens: a page of its own, shown over Hola in a frame, which
// asks to be closed when done.

interface Card {
  label: string
  etikett: string
  title: string
  text: string
  image: string
}

const minuteNow = () => Math.floor(Date.now() / 60_000)

export function Tarjeta() {
  const { me } = useAccount()
  return CLOUD && me ? <Mine key={me.email} /> : null
}

function Mine() {
  const [minute, setMinute] = useState(minuteNow)
  const answer = useQuery(api.tarjeta.mine, { minute })
  // The last answer, kept while the next is on its way: null for never,
  // '' for not yet
  const [url, setUrl] = useState<string | null>()
  if (answer !== undefined && answer !== url) setUrl(answer)
  const [card, setCard] = useState<Card | null>(null)

  useEffect(() => {
    if (!url || card) return
    let gone = false
    fetch(`${url}tarjeta.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Card>) : null))
      .then((c) => {
        if (c && !gone) setCard(c)
      })
      .catch(() => {})
    return () => {
      gone = true
    }
    // (asked for again with each minute until it comes)
  }, [url, card, minute])

  const waiting = url === '' || (!!url && !card)
  useEffect(() => {
    if (!waiting) return
    const look = () => setMinute(minuteNow())
    const t = setInterval(look, 10_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', look)
    }
  }, [waiting])

  return url && card ? <Shown url={url} card={card} /> : null
}

export function Shown({ url, card }: { url: string; card: Card }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const heard = (e: MessageEvent) => {
      if (e.origin === new URL(url).origin && e.data === 'lukk') setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('message', heard)
    window.addEventListener('keydown', key)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('message', heard)
      window.removeEventListener('keydown', key)
      document.documentElement.style.overflow = ''
    }
  }, [open, url])
  return (
    <>
      <button
        type="button"
        className="q-frame q-box q-tarjeta"
        onClick={() => setOpen(true)}
      >
        <img src={url + card.image} alt="" />
        <span>
          <span className="q-label">
            {card.label} <span>· {card.etikett}</span>
          </span>
          <b lang="es">{card.title}</b>
          <em>{card.text}</em>
        </span>
        <ArrowRight className="chev" aria-hidden="true" />
      </button>
      {open &&
        // (over all of Hola, its header and bar included)
        createPortal(
          <iframe
            className="q-tarjeta-open"
            src={url}
            title={card.label}
            allow="autoplay"
          />,
          document.body,
        )}
    </>
  )
}
