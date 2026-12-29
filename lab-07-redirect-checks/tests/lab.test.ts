// Lab 7. The client uses an authorization code only from the redirect it is waiting for.
import { expect, test } from 'vitest'
import { discover, readRedirect, type SignIn } from '../client/oauth.ts'

const server = { issuer: 'https://as.example', authorization_endpoint: 'https://as.example/authorize', token_endpoint: 'https://as.example/token', authorization_response_iss_parameter_supported: true }
const signIn: SignIn = { resource: 'http://localhost:8000/mcp', scope: 'bookings:read', codeVerifier: 'v', state: 'state-1' }
const read = (query: Record<string, string>, s = server) => () => readRedirect(new URLSearchParams(query), s, signIn)

test('returns the code of the right redirect', () => expect(read({ code: 'c', state: 'state-1', iss: server.issuer })()).toBe('c'))
test('refuses a different state', () => expect(read({ code: 'c', state: 'other', iss: server.issuer })).toThrow('state'))
test('refuses a redirect with no state', () => expect(read({ code: 'c', iss: server.issuer })).toThrow('state'))
test('refuses a different issuer', async () => {
  expect(read({ code: 'c', state: 'state-1', iss: 'https://other.example' })).toThrow('iss')
  // The shop names one authorization server, whose metadata gives https://as.example as its issuer.
  const discoverFrom = (named: string) => discover(signIn.resource, (async (url: string) => {
    if (url === signIn.resource) return new Response(null, { status: 401, headers: { 'www-authenticate': 'Bearer resource_metadata="https://shop.example/metadata"' } })
    return Response.json(url === 'https://shop.example/metadata' ? { authorization_servers: [named] } : server)
  }) as typeof fetch)
  expect(await discoverFrom(server.issuer)).toEqual(server)
  await expect(discoverFrom('https://other.example'), 'discover must refuse metadata that names a different issuer (RFC 8414, section 3.3)').rejects.toThrow()
})
test('refuses an issuer that only starts the same', () => {
  for (const end of ['.attacker.example', '/realms/other', '/']) expect(read({ code: 'c', state: 'state-1', iss: `${server.issuer}${end}` })).toThrow('iss')
})
test('refuses a missing issuer when the server says it sends one', () => expect(read({ code: 'c', state: 'state-1' })).toThrow('iss'))
test('accepts a missing issuer from a server that does not send one', () => {
  expect(read({ code: 'c', state: 'state-1' }, { ...server, authorization_response_iss_parameter_supported: false })()).toBe('c')
})
test('checks before it reads an error', () => {
  expect(read({ error: 'access_denied', state: 'other', iss: server.issuer })).toThrow('state')
  // Rules 3 and 4: the right state, an error, and an iss that does not match or is left out.
  const forged = { state: 'state-1', error: 'forged-error', error_description: 'forged-description', error_uri: 'https://forged-uri.example' }
  for (const query of [{ ...forged, iss: 'https://other.example' }, forged]) {
    expect(read(query), 'Rule 3: check iss before reading the error').toThrow('iss')
    expect(read(query), 'Rule 4: the message must not repeat the error of a forged redirect').not.toThrow('forged-')
  }
})
