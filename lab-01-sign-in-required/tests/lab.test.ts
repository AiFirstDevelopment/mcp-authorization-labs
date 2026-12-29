// Lab 1. The shop asks every client for an access token and says where to get one.
import { expect, test } from 'vitest'
import { mcpRequest } from '../../shared/shop.ts'
import { withAuth } from '../src/auth.ts'
import { authFor, get, ISSUER, makeCall, SHOP_URL, token } from './helpers.ts'

const METADATA = 'http://localhost:8000/.well-known/oauth-protected-resource/mcp'

test('refuses a request with no Authorization header', async () => {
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
  expect(await res.json()).toMatchObject({ resource: SHOP_URL, resource_name: 'Bike shop', authorization_servers: [ISSUER], scopes_supported: ['bookings:read'] })
})
test('refuses an access token without the scope bookings:read', async () => {
  expect((await makeCall()('tools/list', {}, await token({ scope: 'profile' }))).status).toBe(403)

  // Rule 1: a request with the scope reaches the shop together with what jwtVerifier reported.
  let received: unknown
  const app = { fetch: async (_request: Request, options?: { authInfo?: unknown }) => { received = options?.authInfo; return new Response() } }
  await withAuth(app, authFor()).fetch(mcpRequest('tools/list', {}, await token()))
  expect(received, 'Rule 1: the shop received no report from jwtVerifier with the request').toMatchObject({ scopes: ['bookings:read'], extra: { sub: 'rider' } })
})
test('answers a request with an access token', async () => {
  expect((await makeCall()('tools/list', {}, await token())).result.tools.length).toBeGreaterThan(0)
})
