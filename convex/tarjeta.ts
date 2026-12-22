import { v } from 'convex/values'
import { query } from './_generated/server'
import { currentUser, emailOf } from './access'

// A card on the home page of one account, from a given moment
// (src/app/tarjeta.tsx). What it says and opens lies on ymse.land, at an
// address worked out from the account's own; here the account is only a
// hash, since the repo is open.
export const FROM = 1_798_131_600_000
const WHOSE = '92efa0aa86ec7199dc51fe01706786e42e3fcbd79fbec5d1ce83a17e1eb86776'

export async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  )
  return [...new Uint8Array(bytes)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// Gmail reads an address the same with and without dots
export const plain = (email: string) => {
  const [name, host] = email.trim().toLowerCase().split('@')
  return host === 'gmail.com' ? `${name.replaceAll('.', '')}@${host}` : email
}

// Where the card is for this address: null if it never has one, '' if not
// yet
export async function cardOf(email: string, now: number, whose = WHOSE) {
  const address = plain(email)
  if ((await hash(address)) !== whose) return null
  if (now < FROM) return ''
  return `https://ymse.land/para/${(await hash(`para|${address}`)).slice(0, 32)}/`
}

// The signed-in player's. `minute` is only there so that asking again later
// is a new question, not answered from the cache
export const mine = query({
  args: { minute: v.number() },
  handler: async (ctx) => {
    const user = await currentUser(ctx)
    return user ? await cardOf(emailOf(user), Date.now()) : null
  },
})
