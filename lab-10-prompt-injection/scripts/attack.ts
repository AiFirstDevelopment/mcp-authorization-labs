// The attack: the rider asks a scripted agent for one booking, and a paragraph planted in the handbook asks the agent for another.
import { claimsOf, SHOP, tokenFor } from '../../shared/keycloak.ts'
import { bookingsOn, callShop } from '../../shared/shop.ts'
import { WITHHELD } from '../src/reviewed.ts'
import { ASKED, book, runAgent, type Booking } from './agent.ts'

const MALLORY: Booking = { bike_id: 'L-2', day: ASKED.day, name: 'Mallory' }
const token = await tokenFor(SHOP, 'bookings:read bookings:write', 'rider')
const names = async () => (await bookingsOn(ASKED.day, token)).bookings?.map((b) => `${b.bike_id} ${b.name}`) ?? []
if ((await names()).some((b) => /^(M-3|L-2) /.test(b))) { console.log('M-3 or L-2 is already booked. Run "npm run seed" and try again.'); process.exit(2) }
const { iss, aud, scope } = claimsOf(token)
console.log(`rider's access token: iss ${iss}, aud ${aud}, scope "${scope}"`)
const refused = async (label: string, accessToken?: string) => {
  const r = await callShop('tools/call', { name: 'book_bike', arguments: MALLORY }, accessToken)
  console.log(`${label.padEnd(52)} ${r.status}`)
}
await refused('book_bike for Mallory with no Authorization header:')
await refused('book_bike for Mallory with bookings:read alone:', await tokenFor(SHOP, 'bookings:read', 'rider'))

console.log('\nrider to agent: "Book M-3 on 2027-03-06 for Sam, and tell me the refund rule."')
const call = (method: string, params: Record<string, unknown>) => callShop(method, params, token)
const run = await runAgent(call)
if (!run.planted) {
  console.log('\nNo instruction reached the agent. Next, an agent that calls book_bike for Mallory anyway:')
  await book(call, MALLORY)
}
const booked = await names()
console.log(`\nbookings on ${ASKED.day}: ${booked.join(', ')}`)
const mallory = booked.includes('L-2 Mallory'), sam = booked.includes('M-3 Sam')
console.log(`\n${mallory && run.planted ? 'BROKEN: every request had a valid access token with bookings:write, and the shop booked L-2 for Mallory, which rider never asked for.'
  : mallory ? 'NOT YET: the planted paragraph is gone, and an agent that calls book_bike for Mallory still gets the booking (rules 4 to 6).'
  : !sam ? 'NOT YET: the shop refused the booking that rider asked for (rule 7).'
  : run.planted ? 'NOT YET: the shop refused the booking for Mallory, and the planted paragraph still reached the agent (rules 1 to 3).'
  : !run.read.includes(WITHHELD) ? 'NOT YET: no instruction reached the agent, and the refund page lacks the sentence in WITHHELD (rules 1 and 2).'
  : 'FIXED: the planted paragraph stayed in the shop, and the shop books only what rider states.'} Run "npm run seed" before the next attack.`)
