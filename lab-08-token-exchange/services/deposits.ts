// The deposits service on http://localhost:8001/deposits: a plain HTTP API, not an MCP server. It accepts only an
// access token that Keycloak issued for this service with the scope deposits:read, and answers for that access token's user.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const ISSUER = 'http://localhost:8080/realms/bikeshop'
export const DEPOSITS_URL = 'http://localhost:8001/deposits'

const USERS = new URL('../../users.json', import.meta.url).pathname
const userIds = (): Record<string, string> => (existsSync(USERS) ? JSON.parse(readFileSync(USERS, 'utf8')) : {})
const DEPOSITS: Record<string, { day: string; dollars: number }[]> = {
  rider: [{ day: '2027-03-06', dollars: 120 }],
  sam: [{ day: '2027-03-03', dollars: 120 }, { day: '2027-03-07', dollars: 120 }],
}

export async function answer(authorization: string | undefined, keys: JWTVerifyGetKey, ids = userIds()): Promise<{ status: number; body: object }> {
  try {
    const { payload } = await jwtVerify(authorization?.replace(/^Bearer /i, '') ?? '', keys, { issuer: ISSUER, audience: DEPOSITS_URL })
    if (!String(payload.scope ?? '').split(' ').includes('deposits:read')) return { status: 403, body: { error: 'insufficient_scope' } }
    const user = Object.keys(ids).find((name) => ids[name] === payload.sub)
    return { status: 200, body: { deposits: user ? DEPOSITS[user] : [] } }
  } catch (e) {
    return { status: 401, body: { error: 'invalid_token', error_description: (e as Error).message } }
  }
}

if (import.meta.filename === process.argv[1]) {
  const keys = createRemoteJWKSet(new URL(`${ISSUER}/protocol/openid-connect/certs`))
  createServer(async (req, res) => {
    const { status, body } = await answer(req.headers.authorization, keys)
    console.error(`deposits: ${status}${'error_description' in body ? ` ${body.error_description}` : ''}`)
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  }).listen(8001, 'localhost', () => console.error(`deposits: serving on ${DEPOSITS_URL}`))
}
