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
export const challengeOf = (codeVerifier: string) => createHash('sha256').update(codeVerifier).digest('base64url')

export type SignIn = { resource: string; scope: string; codeVerifier: string; state: string }

export function authorizationUrl(server: ServerMetadata, signIn: SignIn): URL {
  const url = new URL(server.authorization_endpoint)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: signIn.scope,
    resource: signIn.resource,
    state: signIn.state,
    code_challenge: challengeOf(signIn.codeVerifier),
    code_challenge_method: 'S256',
  }).toString()
  return url
}

// Reads the redirect and returns the authorization code, after two checks: `state` proves that the redirect
// answers this sign-in, and `iss` (RFC 9207) names the authorization server that sent it.
export function readRedirect(params: URLSearchParams, server: ServerMetadata, signIn: SignIn): string {
  if (params.get('state') !== signIn.state) throw new Error('the redirect does not belong to this sign-in: state is different')
  const iss = params.get('iss')
  if (iss === null ? server.authorization_response_iss_parameter_supported : iss !== server.issuer) {
    throw new Error('the redirect came from another authorization server: iss is missing or different')
  }
  const code = params.get('code')
  if (!code) throw new Error(`the redirect has no code: ${params.get('error') ?? 'no error given'}`)
  return code
}

export async function exchangeCode(server: ServerMetadata, code: string, signIn: SignIn, send: typeof fetch = fetch): Promise<string> {
  const res = await send(server.token_endpoint, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      resource: signIn.resource,
      code,
      code_verifier: signIn.codeVerifier,
    }),
  })
  if (!res.ok) throw new Error(`the token request failed: ${res.status} ${await res.text()}`)
  return ((await res.json()) as { access_token: string }).access_token
}
