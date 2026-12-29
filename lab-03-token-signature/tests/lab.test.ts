// Lab 3. The shop accepts only an access token that Keycloak signed, for this realm, that has not expired.
import { expect, test } from 'vitest'
import { ISSUER, makeCall, token } from './helpers.ts'

const status = async (accessToken: string) => (await makeCall()('tools/list', {}, accessToken)).status
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = () => Math.floor(Date.now() / 1000)

test('refuses an access token signed with another key', async () => expect(await status(await token({}, 'attacker'))).toBe(401))
test('refuses an access token with no signature', async () => {
  const claims = { iss: ISSUER, aud: 'http://localhost:8000/mcp', sub: 'x', scope: 'bookings:read', exp: now() + 300 }
  expect(await status(`${part({ alg: 'none' })}.${part(claims)}.`)).toBe(401)
})
test('refuses an access token whose claims were changed after signing', async () => {
  const [header, claims, signature] = (await token({ scope: 'profile' })).split('.')
  const changed = { ...JSON.parse(Buffer.from(claims, 'base64url').toString()), scope: 'bookings:read' }
  expect(await status(`${header}.${part(changed)}.${signature}`)).toBe(401)
})
test('refuses an access token from another issuer', async () => expect(await status(await token({ iss: 'http://localhost:8080/realms/other' }))).toBe(401))
test('refuses an expired access token', async () => expect(await status(await token({ exp: now() - 60 }))).toBe(401))
test('refuses text that is not an access token', async () => expect(await status('hello')).toBe(401))
test('accepts an access token that Keycloak signed', async () => expect(await status(await token())).toBe(200))
