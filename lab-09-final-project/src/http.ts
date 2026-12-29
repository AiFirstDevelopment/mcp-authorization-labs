// The server over Streamable HTTP on http://localhost:8000/mcp, with sign-in through Keycloak. It keeps no session:
// every request has its own protocol version and capabilities, and an access token in its Authorization header.
import { createMcpHandler, localhostAllowedOrigins, originValidationResponse, type AuthInfo } from '@modelcontextprotocol/server'
import { toNodeHandler } from '@modelcontextprotocol/node'
import { createServer } from 'node:http'
import { keycloakAuth, withAuth, type Auth } from './auth.ts'
import { makeServer, openShop, type Shop } from './server.ts'

export const PORT = Number(process.env.PORT ?? 8000)
export const MCP_URL = new URL(`http://localhost:${PORT}/mcp`)

// The whole HTTP server as one fetch function, so the tests can call it without a socket.
export function makeHttpApp(shop: Shop, auth: Auth) {
  const mcp = createMcpHandler(() => makeServer(shop), { legacy: 'reject', onerror: (e) => console.error('bikeshop:', e.message) })
  const app = {
    async fetch(request: Request, options?: { authInfo?: AuthInfo }): Promise<Response> {
      if (new URL(request.url).pathname !== MCP_URL.pathname) return new Response('Not found', { status: 404 })
      // A request from a web page that is not on this machine gets 403.
      return originValidationResponse(request, localhostAllowedOrigins()) ?? mcp.fetch(request, options)
    },
  }
  return withAuth(app, auth)
}

if (import.meta.filename === process.argv[1]) {
  process.loadEnvFile(new URL('../../.env', import.meta.url).pathname) // the shop's client secret, used from lab 8
  const auth = await keycloakAuth(MCP_URL)
  createServer(toNodeHandler(makeHttpApp(openShop(), auth))).listen(PORT, 'localhost', () =>
    console.error(`bikeshop: serving on ${MCP_URL.href}, sign-in through ${auth.issuer}`))
}
