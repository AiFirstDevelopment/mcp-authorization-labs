// Access tokens signed here with a key made for the test, and the shop called in memory: no Keycloak, no network.
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { mcpRequest, readReply, type Reply } from '../../shared/shop.ts'
import type { Auth } from '../src/auth.ts'
import { newStateKey } from '../src/booking-state.ts'
import { openDb, seed } from '../src/db.ts'
import { loadHandbook } from '../src/handbook.ts'
import { makeHttpApp, MCP_URL } from '../src/http.ts'
import { reviewedHashes } from '../src/reviewed.ts'
import type { Shop } from '../src/server.ts'

export const ISSUER = 'http://localhost:8080/realms/bikeshop'
export const SHOP_URL = MCP_URL.href
const real = await generateKeyPair('RS256')
const forged = await generateKeyPair('RS256')
const jwk = { ...(await exportJWK(real.publicKey)), kid: 'test', alg: 'RS256' }
export const keys = createLocalJWKSet({ keys: [jwk] })

export const authFor = (resource = MCP_URL): Auth => ({
  resource, issuer: ISSUER, keys,
  oauthMetadata: {
    issuer: ISSUER, authorization_endpoint: `${ISSUER}/protocol/openid-connect/auth`,
    token_endpoint: `${ISSUER}/protocol/openid-connect/token`, response_types_supported: ['code'],
  },
})

export type Claims = { iss?: string; aud?: string | string[]; sub?: string; scope?: string; exp?: number }
export async function token(claims: Claims = {}, signer: 'keycloak' | 'attacker' = 'keycloak'): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const all = { iss: ISSUER, aud: SHOP_URL, sub: 'rider', azp: 'test', scope: 'bookings:read', exp: now + 300, ...claims }
  const jwt = new SignJWT(Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined))).setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: 'test' }).setIssuedAt(now)
  return jwt.sign(signer === 'keycloak' ? real.privateKey : forged.privateKey)
}

// The handbook and the list of reviewed paragraphs are the files in docs unless a test passes its own.
export function memoryShop(handbook = loadHandbook(), reviewed = reviewedHashes()): Shop {
  const db = openDb(':memory:')
  seed(db)
  return { db, handbook, reviewed, stateKey: newStateKey() }
}

export const makeCall = (shop = memoryShop(), auth = authFor()) => {
  const app = makeHttpApp(shop, auth)
  return async (method: string, params: Record<string, unknown> = {}, accessToken?: string): Promise<Reply> => readReply(await app.fetch(mcpRequest(method, params, accessToken)))
}
export const get = async (url: string) => makeHttpApp(memoryShop(), authFor()).fetch(new Request(url))

export const FORM = { booking: { action: 'accept', content: { height_cm: 172, accept_deposit: true } } }
export const SAMS_BIKE = { name: 'book_bike', arguments: { bike_id: 'M-3', day: '2027-03-06', name: 'Sam' } }
