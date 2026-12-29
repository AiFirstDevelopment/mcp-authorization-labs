// Keycloak for the labs: its generated passwords in .env, two users, and access tokens for the attacks.
//
//   node shared/keycloak.ts env     add the generated passwords to .env if they are missing
//   node shared/keycloak.ts users   wait for Keycloak, then create the users rider and sam
//   node shared/keycloak.ts token <resource> [scope] [user]    print an access token
//
// Nothing here prints a password.
import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

export const KEYCLOAK = 'http://localhost:8080'
export const ISSUER = `${KEYCLOAK}/realms/bikeshop`
export const SHOP = 'http://localhost:8000/mcp'
export const REVIEWS = 'http://localhost:9000/mcp'
export type User = 'rider' | 'sam'
const USERS: User[] = ['rider', 'sam']
const ENV = new URL('../.env', import.meta.url).pathname
const USER_IDS = new URL('../users.json', import.meta.url).pathname

export function readEnv(): Record<string, string> {
  if (!existsSync(ENV)) return {}
  return Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
}

function ensureEnv() {
  const env = readEnv()
  const missing = ['KEYCLOAK_ADMIN_PASSWORD', 'KEYCLOAK_TEST_PASSWORD', 'SHOP_CLIENT_SECRET'].filter((k) => !env[k])
  if (missing.length) {
    const before = existsSync(ENV) ? readFileSync(ENV, 'utf8') : ''
    appendFileSync(ENV, (before && !before.endsWith('\n') ? '\n' : '') + missing.map((k) => `${k}=${randomBytes(18).toString('base64url')}`).join('\n') + '\n')
  }
  console.log(missing.length ? `.env: added ${missing.join(', ')}` : '.env: the passwords are there')
}

async function createUsers() {
  const env = readEnv()
  for (let i = 0; ; i++) {
    if (await fetch(`${ISSUER}/.well-known/oauth-authorization-server`).then((r) => r.ok, () => false)) break
    if (i === 120) throw new Error(`Keycloak did not answer on ${KEYCLOAK} within two minutes`)
    await new Promise((r) => setTimeout(r, 1000))
  }
  const signIn = await fetch(`${KEYCLOAK}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'password', client_id: 'admin-cli', username: 'admin', password: env.KEYCLOAK_ADMIN_PASSWORD }),
  })
  if (!signIn.ok) throw new Error(`Keycloak admin sign-in failed: ${signIn.status}. Run "npm run keycloak:down", then "npm run keycloak:up".`)
  const headers = { authorization: `Bearer ${(await signIn.json()).access_token}`, 'content-type': 'application/json' }
  const users = `${KEYCLOAK}/admin/realms/bikeshop/users`
  const ids: Record<string, string> = {}
  for (const username of USERS) {
    const find = async () => (await (await fetch(`${users}?exact=true&username=${username}`, { headers })).json())[0]?.id as string | undefined
    if (!(await find())) {
      const res = await fetch(users, { method: 'POST', headers, body: JSON.stringify({
        username, enabled: true, emailVerified: true, firstName: username, lastName: 'Lab', email: `${username}@example.com`,
        credentials: [{ type: 'password', value: env.KEYCLOAK_TEST_PASSWORD, temporary: false }],
      }) })
      if (res.status !== 201) throw new Error(`creating ${username} failed: ${res.status} ${await res.text()}`)
    }
    ids[username] = (await find())!
  }
  writeFileSync(USER_IDS, JSON.stringify(ids, null, 2) + '\n')
  console.log(`Keycloak: the users ${USERS.join(' and ')} are ready; their password is KEYCLOAK_TEST_PASSWORD in .env`)
}

// An access token for one user, issued for one resource. It uses the resource owner password credentials grant
// of a client that exists only for the labs, so an attack needs no browser. OAuth 2.1 leaves that grant out; lab 2 signs in properly.
export async function tokenFor(resource = SHOP, scope = 'bookings:read', user: User = 'rider'): Promise<string> {
  const res = await fetch(`${ISSUER}/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'password', client_id: 'bikeshop-test', username: user, password: readEnv().KEYCLOAK_TEST_PASSWORD ?? '', scope, resource }),
  }).catch(() => undefined)
  if (!res?.ok) {
    console.error(`No access token from Keycloak${res ? `: ${res.status} ${await res.text()}` : ''}. Run "npm run keycloak:up" and try again.`)
    process.exit(2)
  }
  return (await res.json()).access_token
}

export const claimsOf = (token: string): Record<string, unknown> => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())

if (import.meta.filename === process.argv[1]) {
  const [command, ...args] = process.argv.slice(2)
  if (command === 'env') ensureEnv()
  else if (command === 'users') await createUsers()
  else if (command === 'token') console.log(await tokenFor(args[0], args[1], args[2] as User))
  else { console.error('usage: node shared/keycloak.ts env | users | token <resource> [scope] [user]'); process.exit(1) }
}
