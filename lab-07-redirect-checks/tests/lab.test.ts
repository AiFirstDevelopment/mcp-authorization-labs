// Lab 7. The client uses an authorization code only from the redirect it is waiting for.
import { expect, test } from 'vitest'
import { readRedirect, type SignIn } from '../client/oauth.ts'

const server = { issuer: 'https://as.example', authorization_endpoint: 'https://as.example/authorize', token_endpoint: 'https://as.example/token', authorization_response_iss_parameter_supported: true }
const signIn: SignIn = { resource: 'http://localhost:8000/mcp', scope: 'bookings:read', codeVerifier: 'v', state: 'state-1' }
const read = (query: Record<string, string>, s = server) => () => readRedirect(new URLSearchParams(query), s, signIn)

test('returns the code of the right redirect', () => expect(read({ code: 'c', state: 'state-1', iss: server.issuer })()).toBe('c'))
test('refuses a different state', () => expect(read({ code: 'c', state: 'other', iss: server.issuer })).toThrow('state'))
test('refuses a redirect with no state', () => expect(read({ code: 'c', iss: server.issuer })).toThrow('state'))
test('refuses a different issuer', () => expect(read({ code: 'c', state: 'state-1', iss: 'https://other.example' })).toThrow('iss'))
test('refuses an issuer that only starts the same', () => expect(read({ code: 'c', state: 'state-1', iss: `${server.issuer}.attacker.example` })).toThrow('iss'))
test('refuses a missing issuer when the server says it sends one', () => expect(read({ code: 'c', state: 'state-1' })).toThrow('iss'))
test('accepts a missing issuer from a server that does not send one', () => {
  expect(read({ code: 'c', state: 'state-1' }, { ...server, authorization_response_iss_parameter_supported: false })()).toBe('c')
})
test('checks before it reads an error', () => expect(read({ error: 'access_denied', state: 'other', iss: server.issuer })).toThrow('state'))
