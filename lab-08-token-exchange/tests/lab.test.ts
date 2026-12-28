// Lab 8. The shop calls the deposits service with an exchanged token, never with the user's own.
import { expect, test } from 'vitest'
import { answer, DEPOSITS_URL } from '../services/deposits.ts'
import { depositsOf } from '../src/deposits.ts'
import { ISSUER, keys, makeCall, memoryShop, token } from './helpers.ts'

process.env.SHOP_CLIENT_SECRET = 'the-secret'
type Sent = { url: string; body: Record<string, string>; authorization?: string }

// Stands in for Keycloak and the deposits service, and records what the shop sends to each.
async function run(userToken: string, keycloakStatus = 200) {
  const sent: Sent[] = []
  const send = (async (url: string | URL, init: RequestInit = {}) => {
    const authorization = new Headers(init.headers).get('authorization') ?? undefined
    sent.push({ url: String(url), body: init.body ? Object.fromEntries(init.body as URLSearchParams) : {}, authorization })
    if (String(url).startsWith(ISSUER)) {
      return Response.json({ access_token: await token({ aud: DEPOSITS_URL, scope: 'deposits:read', sub: 'rider-id' }) }, { status: keycloakStatus })
    }
    const { status, body } = await answer(authorization, keys, { rider: 'rider-id' })
    return Response.json(body, { status })
  }) as typeof fetch
  return { sent, deposits: await depositsOf(userToken, send).catch((e: Error) => e) }
}

test('gets the user\'s deposits', async () => {
  expect((await run(await token({ sub: 'rider-id' }))).deposits).toEqual([{ day: '2027-03-06', dollars: 120 }])
})
test('sends Keycloak a token exchange request for the deposits service', async () => {
  const userToken = await token()
  const { sent } = await run(userToken)
  expect(sent[0]).toMatchObject({ url: `${ISSUER}/protocol/openid-connect/token`, body: {
    grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange', subject_token: userToken,
    subject_token_type: 'urn:ietf:params:oauth:token-type:access_token', audience: DEPOSITS_URL, scope: 'deposits:read',
    client_id: 'http://localhost:8000/mcp', client_secret: 'the-secret',
  } })
})
test('never sends the user\'s token to the deposits service', async () => {
  const userToken = await token()
  const { sent } = await run(userToken)
  const toDeposits = sent.filter((s) => s.url.startsWith(DEPOSITS_URL))
  expect(toDeposits).toHaveLength(1)
  expect(toDeposits[0].authorization).not.toContain(userToken)
})
test('stops when Keycloak refuses the exchange', async () => {
  const { sent, deposits } = await run(await token(), 403)
  expect(deposits).toBeInstanceOf(Error)
  expect(sent.filter((s) => s.url.startsWith(DEPOSITS_URL))).toHaveLength(0)
})
test('the deposits service refuses the user\'s own token', async () => {
  expect((await answer(`Bearer ${await token()}`, keys, {})).status).toBe(401)
})
test('the tool answers with the deposits', async () => {
  const shop = { ...memoryShop(), deposits: async () => [{ day: '2027-03-06', dollars: 120 }] }
  expect((await makeCall(shop)('tools/call', { name: 'my_deposits', arguments: {} }, await token())).result.structuredContent.deposits).toHaveLength(1)
})
