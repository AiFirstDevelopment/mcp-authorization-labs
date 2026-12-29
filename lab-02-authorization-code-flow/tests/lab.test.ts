// Lab 2. The client's part of the authorization code flow, with no Keycloak and no network.
import { expect, test } from 'vitest'
import { authorizationUrl, challengeOf, exchangeCode, REDIRECT_URI, type SignIn } from '../client/oauth.ts'

const server = { issuer: 'https://as.example', authorization_endpoint: 'https://as.example/authorize', token_endpoint: 'https://as.example/token' }
// The code verifier and code challenge of RFC 7636, appendix B.
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
const signIn: SignIn = { resource: 'http://localhost:8000/mcp', scope: 'bookings:read', codeVerifier: VERIFIER, state: 'state-1' }

test('makes the code challenge of RFC 7636', () => expect(challengeOf(VERIFIER)).toBe(CHALLENGE))
test('builds the authorization request', () => {
  const url = authorizationUrl(server, signIn)
  expect(url.origin + url.pathname).toBe(server.authorization_endpoint)
  expect(Object.fromEntries(url.searchParams)).toEqual({
    response_type: 'code', client_id: 'bikeshop-host', redirect_uri: REDIRECT_URI, scope: 'bookings:read',
    resource: 'http://localhost:8000/mcp', state: 'state-1', code_challenge: CHALLENGE, code_challenge_method: 'S256',
  })
})
test('keeps the code verifier out of the browser', () => expect(authorizationUrl(server, signIn).href).not.toContain(VERIFIER))
test('exchanges the code, with the code verifier', async () => {
  let sent: { url: string; body: Record<string, string> } | undefined
  const send = (async (input: string | URL | Request, init?: RequestInit) => {
    const request = new Request(input, init)
    sent = { url: request.url, body: Object.fromEntries(new URLSearchParams(await request.text())) }
    return Response.json({ access_token: 'the-token', token_type: 'Bearer' })
  }) as typeof fetch
  expect(await exchangeCode(server, 'code-1', signIn, send)).toBe('the-token')
  expect(sent).toEqual({ url: server.token_endpoint, body: {
    grant_type: 'authorization_code', client_id: 'bikeshop-host', redirect_uri: REDIRECT_URI,
    resource: 'http://localhost:8000/mcp', code: 'code-1', code_verifier: VERIFIER,
  } })
})
test('fails when the token endpoint refuses', async () => {
  const send = (async () => Response.json({ error: 'invalid_grant' }, { status: 400 })) as unknown as typeof fetch
  await expect(exchangeCode(server, 'code-1', signIn, send)).rejects.toThrow('400')
})
