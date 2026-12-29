// Asks the shop for two users' deposits. The deposits service prints every request it gets in its own terminal.
import { createConnection } from 'node:net'
import { claimsOf, readEnv, SHOP, tokenFor } from '../../shared/keycloak.ts'
import { callShop } from '../../shared/shop.ts'
import { DEPOSITS_URL, depositsOf } from '../src/deposits.ts'

// Opens a connection and sends nothing, so the deposits service prints nothing.
const running = await new Promise<boolean>((done) => {
  const socket = createConnection({ port: 8001, host: 'localhost' })
  socket.once('connect', () => { socket.destroy(); done(true) })
  socket.once('error', () => done(false))
})
if (!running) {
  console.error('The deposits service is not answering on port 8001. Run "npm run deposits" in another terminal and try again.')
  process.exit(2)
}

const list = async (user: 'rider' | 'sam') => {
  const r = await callShop('tools/call', { name: 'my_deposits', arguments: {} }, await tokenFor(SHOP, 'bookings:read', user))
  console.log(`${user}: ${r.result?.content?.[0]?.text}`)
  return r.result?.structuredContent?.deposits?.length as number | undefined
}

// Runs the shop's depositsOf here with the rider's access token, and reads the access token meant for the deposits service.
// The request stays in this script. A request to Keycloak goes to Keycloak.
async function tokenSent(): Promise<'the user\'s' | 'a new one' | undefined> {
  const userToken = await tokenFor(SHOP, 'bookings:read', 'rider')
  const realFetch = globalThis.fetch
  let sent: Awaited<ReturnType<typeof tokenSent>>
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init)
    if (new URL(request.url).port !== new URL(DEPOSITS_URL).port) return realFetch(request)
    if ([request.url, await request.text(), ...request.headers.values()].some((value) => value.includes(userToken))) sent = 'the user\'s'
    else if (!sent && isForDeposits(request.headers.get('authorization'))) sent = 'a new one'
    return Response.json({ deposits: [] })
  }
  process.env.SHOP_CLIENT_SECRET = readEnv().SHOP_CLIENT_SECRET
  await depositsOf(userToken).catch(() => undefined)
  globalThis.fetch = realFetch
  return sent
}
function isForDeposits(authorization: string | null): boolean {
  try { return [claimsOf(authorization ?? '').aud].flat().includes(DEPOSITS_URL) } catch { return false }
}
const [rider, sam] = [await list('rider'), await list('sam')]
const right = rider === 1 && sam === 2
const sent = await tokenSent()
console.log(`\n${right && sent === 'the user\'s' ? 'BROKEN: the shop still sends the user\'s access token to the deposits service. If you changed services/deposits.ts, undo that change and restart the deposits service. Then change src/deposits.ts.'
  : right ? 'FIXED: each user sees only their own deposits, and the deposits service received no user\'s access token.'
  : sent === 'a new one' ? 'NOT YET: the shop gets an access token for the deposits service, but does not return the right deposits: rider has 1 and sam has 2. Check rule 1 in the README, and check what depositsOf returns.'
  : 'BROKEN: the shop sent the user\'s access token to the deposits service, or failed to get a new one.'}`)
