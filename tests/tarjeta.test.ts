import { afterEach, describe, expect, test, vi } from 'vitest'
import { convexTest } from 'convex-test'
import schema from '../convex/schema'
import { api } from '../convex/_generated/api'
import { ADMIN_EMAIL } from '../convex/auth'
import { FROM, cardOf, hash } from '../convex/tarjeta'

const modules = import.meta.glob('../convex/**/*.{ts,js}')

afterEach(() => vi.useRealTimers())

describe('the card for one account', () => {
  test('is nobody else’s, early or late, the admin’s neither', async () => {
    vi.useFakeTimers()
    const t = convexTest(schema, modules)
    const as = async (email: string) => {
      const id = await t.run((ctx) => ctx.db.insert('users', { email }))
      return t.withIdentity({ subject: `${id}|s` })
    }
    const admin = await as(ADMIN_EMAIL)
    const ola = await as('ola@example.com')
    for (const now of [FROM - 1000, FROM + 1000]) {
      vi.setSystemTime(now)
      for (const who of [t, ola, admin])
        expect(await who.query(api.tarjeta.mine, { minute: now })).toBeNull()
    }
  })

  test('comes at its moment, and not before', async () => {
    const whose = await hash('kari.n@example.com')
    const at = (now: number, email = 'kari.n@example.com') =>
      cardOf(email, now, whose)
    expect(await at(FROM - 1)).toBe('')
    expect(await at(FROM)).toMatch(
      /^https:\/\/ymse\.land\/para\/[0-9a-f]{32}\/$/,
    )
    expect(await at(FROM, 'ola@example.com')).toBeNull()
  })

  test('takes a Gmail address with and without dots as the same', async () => {
    const whose = await hash('karin@gmail.com')
    const [a, b] = await Promise.all(
      ['karin@gmail.com', 'Kari.N@gmail.com'].map((e) =>
        cardOf(e, FROM, whose),
      ),
    )
    expect(a).toBeTruthy()
    expect(b).toBe(a)
  })
})
