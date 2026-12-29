// Authorization for the bike shop's MCP server. Keycloak is the authorization server: it signs users in
// and issues access tokens. This file is the resource server's part: it requires an access token.
import {
  getOAuthProtectedResourceMetadataUrl, OAuthError, OAuthErrorCode, oauthMetadataResponse, requireBearerAuth,
  type AuthInfo, type OAuthMetadata, type OAuthTokenVerifier,
} from '@modelcontextprotocol/server'
import { createRemoteJWKSet, decodeJwt, type JWTVerifyGetKey } from 'jose'

export const ISSUER = process.env.ISSUER ?? 'http://localhost:8080/realms/bikeshop'
export const READ = 'bookings:read'

export type Auth = { resource: URL; issuer: string; keys: JWTVerifyGetKey; oauthMetadata: OAuthMetadata }

// Reads one access token and reports its client, scopes, expiry and user.
export function jwtVerifier(auth: Auth): OAuthTokenVerifier {
  return {
    async verifyAccessToken(token: string): Promise<AuthInfo> {
      try {
        const payload = decodeJwt(token)
        return {
          token,
          clientId: String(payload.azp ?? ''),
          scopes: String(payload.scope ?? '').split(' ').filter(Boolean),
          expiresAt: payload.exp,
          extra: { sub: payload.sub },
        }
      } catch (e) {
        throw new OAuthError(OAuthErrorCode.InvalidToken, (e as Error).message)
      }
    },
  }
}

// Keycloak's metadata and the address of its public keys, read from Keycloak when the shop starts.
export async function keycloakAuth(resource: URL, issuer = ISSUER): Promise<Auth> {
  const res = await fetch(`${issuer}/.well-known/oauth-authorization-server`).catch(() => undefined)
  if (!res?.ok) throw new Error(`Keycloak is not answering at ${issuer}. Run "npm run keycloak:up".`)
  const oauthMetadata = (await res.json()) as OAuthMetadata
  return { resource, issuer, oauthMetadata, keys: createRemoteJWKSet(new URL(String(oauthMetadata.jwks_uri))) }
}

type App = { fetch(request: Request, options?: { authInfo?: AuthInfo }): Promise<Response> }

// Requires an access token for the MCP endpoint.
export function withAuth(app: App, auth: Auth) {
  // TODO 1: refuse a request to auth.resource.pathname that has no valid access token.
  // TODO 2: make the 401 name the address of the protected resource metadata.
  // TODO 3: publish that document.
  return {
    async fetch(request: Request): Promise<Response> {
      return app.fetch(request)
    },
  }
}
