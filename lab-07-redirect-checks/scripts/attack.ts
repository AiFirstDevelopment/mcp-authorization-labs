// The attack: while your client waits for Keycloak's redirect, another page sends the browser to the client's
// redirect URI first, with the attacker's authorization code. The client's token request is caught here, not sent.
import { discover, exchangeCode, randomValue, readRedirect, type SignIn } from '../client/oauth.ts'
import { SHOP } from '../../shared/keycloak.ts'
import { whatToStart } from '../../shared/shop.ts'

const server = await discover(SHOP).catch(async (e: Error) => { console.error(`${e.message}${await whatToStart(e)}`); process.exit(2) })
const signIn: SignIn = { resource: SHOP, scope: 'bookings:read', codeVerifier: randomValue(), state: randomValue() }

async function deliver(label: string, query: Record<string, string>): Promise<boolean> {
  let used = false
  const caught = (async () => { used = true; return Response.json({ access_token: 'caught', token_type: 'Bearer' }) }) as unknown as typeof fetch
  try {
    await exchangeCode(server, readRedirect(new URLSearchParams(query), server, signIn), signIn, caught)
    console.log(`${label}\n   the client sent the code to the token endpoint`)
  } catch (e) {
    console.log(`${label}\n   refused: ${(e as Error).message}`)
  }
  return used
}
const wrongState = await deliver('1. The attacker\'s code, with the wrong state', { code: 'attackers-code', state: 'guess', iss: server.issuer })
const wrongIssuer = await deliver('2. A redirect from another authorization server', { code: 'a-code', state: signIn.state, iss: 'https://attacker.example' })
const noIssuer = await deliver('3. The same redirect with iss left out', { code: 'a-code', state: signIn.state })
const genuine = await deliver('4. Keycloak\'s redirect', { code: 'a-code', state: signIn.state, iss: server.issuer })
const stopped = [wrongState, wrongIssuer, noIssuer].filter((used) => !used).length
console.log(`\n${stopped === 3 && genuine ? 'FIXED: the client uses a code only from the redirect it is waiting for.'
  : !genuine ? 'NOT YET: the client refuses Keycloak\'s own redirect.'
  : `BROKEN: the client used the code from ${3 - stopped} of the 3 forged redirects.`}`)
