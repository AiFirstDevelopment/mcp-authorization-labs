// The client's part of the authorization code flow with PKCE, written by hand: find the authorization
// server, build the authorization URL, and exchange the authorization code for an access token.
import { createHash, randomBytes } from 'node:crypto'

export const CLIENT_ID = 'bikeshop-host'
export const REDIRECT_URI = 'http://127.0.0.1:8976/callback'

export type ServerMetadata = { issuer: string; authorization_endpoint: string; token_endpoint: string; authorization_response_iss_parameter_supported?: boolean }

// From the shop's 401 to Keycloak's metadata: each document names the next address.
export async function discover(resource: string, send: typeof fetch = fetch): Promise<ServerMetadata> {
  const refused = await send(resource, { method: 'POST' })
  const metadataUrl = refused.headers.get('www-authenticate')?.match(/resource_metadata="([^"]*)"/)?.[1]
  if (!metadataUrl) throw new Error(`${resource} did not say where to sign in`)
  const { authorization_servers: [issuer] } = (await (await send(metadataUrl)).json()) as { authorization_servers: string[] }
  const server = (await (await send(`${issuer}/.well-known/oauth-authorization-server`)).json()) as ServerMetadata
  if (server.issuer !== issuer) throw new Error(`the authorization server metadata of ${issuer} names ${server.issuer ? `a different issuer: ${server.issuer}` : 'no issuer'}`)
  return server
}

export const randomValue = () => randomBytes(32).toString('base64url')

// PKCE's S256 method: the SHA-256 hash of the code verifier, in base64url.
export const challengeOf = (codeVerifier: string): string => {
  throw new Error('TODO 1: return the code challenge')
}

export type SignIn = { resource: string; scope: string; codeVerifier: string; state: string }

export function authorizationUrl(server: ServerMetadata, signIn: SignIn): URL {
  const url = new URL(server.authorization_endpoint)
  // TODO 2: add the eight query parameters of the authorization request.
  return url
}

// Reads the redirect from the authorization server and returns the authorization code.
export function readRedirect(params: URLSearchParams): string {
  const code = params.get('code')
  if (!code) throw new Error(`the redirect has no code: ${params.get('error') ?? 'no error given'}`)
  return code
}

export async function exchangeCode(server: ServerMetadata, code: string, signIn: SignIn, send: typeof fetch = fetch): Promise<string> {
  throw new Error('TODO 3: exchange the authorization code for an access token')
}
