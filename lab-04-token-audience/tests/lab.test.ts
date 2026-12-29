// Lab 4. The shop accepts an access token only if the access token was issued for the shop.
import { expect, test } from 'vitest'
import { authFor, makeCall, SHOP_URL, token } from './helpers.ts'

const REVIEWS = 'http://localhost:9000/mcp'
const status = async (aud?: string | string[]) => (await makeCall()('tools/list', {}, await token({ aud }))).status

test('refuses an access token issued for another service', async () => expect(await status(REVIEWS)).toBe(401))
test('refuses an access token issued for several other services', async () => expect(await status([REVIEWS, 'http://localhost:9001/mcp'])).toBe(401))
test('refuses an access token that names no service', async () => expect(await status(undefined)).toBe(401))
test('refuses a URL that starts with the shop\'s URL', async () => expect(await status(`${SHOP_URL}-reviews`)).toBe(401))
test('refuses a part of the shop\'s URL', async () => expect(await status('mcp')).toBe(401))
test('accepts an access token issued for the shop', async () => expect(await status(SHOP_URL)).toBe(200))
test('accepts an access token issued for the shop and another service', async () => expect(await status([REVIEWS, SHOP_URL])).toBe(200))
test('compares with the configured URL, not one written in the code', async () => {
  const call = makeCall(undefined, { ...authFor(), resource: new URL('https://bikes.example/mcp') })
  // The gate guards the configured path, so the same request is checked against the other URL.
  expect((await call('tools/list', {}, await token({ aud: SHOP_URL }))).status).toBe(401)
  expect((await call('tools/list', {}, await token({ aud: 'https://bikes.example/mcp' }))).status).toBe(200)
})
