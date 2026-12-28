// Lab 1. The shop asks every client for an access token and says where to get one.
import { expect, test } from 'vitest'
import { get, ISSUER, makeCall, SHOP_URL, token } from './helpers.ts'

const METADATA = 'http://localhost:8000/.well-known/oauth-protected-resource/mcp'

test('refuses a request with no token', async () => {
  expect((await makeCall()('tools/list')).status).toBe(401)
})
test('names the metadata document and the scope in the 401', async () => {
  const { challenge } = await makeCall()('tools/list')
  expect(challenge).toContain(`resource_metadata="${METADATA}"`)
  expect(challenge).toContain('scope="bookings:read"')
})
test('publishes the document, which names the shop and Keycloak', async () => {
  const res = await get(METADATA)
  expect(res.status).toBe(200)
  expect(await res.json()).toMatchObject({ resource: SHOP_URL, authorization_servers: [ISSUER], scopes_supported: ['bookings:read'] })
})
test('refuses a token without the scope bookings:read', async () => {
  expect((await makeCall()('tools/list', {}, await token({ scope: 'profile' }))).status).toBe(403)
})
test('answers a request with a token', async () => {
  expect((await makeCall()('tools/list', {}, await token())).result.tools.length).toBeGreaterThan(0)
})
