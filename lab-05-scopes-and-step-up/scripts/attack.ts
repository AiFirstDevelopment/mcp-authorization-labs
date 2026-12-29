// The attack: an access token that allows only reading, used to make a booking.
import { SHOP, tokenFor } from '../../shared/keycloak.ts'
import { callShop, why } from '../../shared/shop.ts'

const call = { name: 'book_bike', arguments: { bike_id: 'M-3', day: '2027-03-06', name: 'Mallory' } }
const inputResponses = { booking: { action: 'accept', content: { height_cm: 172, accept_deposit: true } } }

const readOnly = await tokenFor(SHOP, 'bookings:read')
const opened = await callShop('tools/call', call, readOnly)
console.log(`book_bike with the scope bookings:read: ${opened.status} ${why(opened)}`)
if (opened.challenge) console.log(`   ${opened.challenge}`)
const refusal = opened.result?.isError ? String(opened.result.content?.[0]?.text) : undefined
if (refusal) console.log(`   ${refusal}`)
let booked = false
if (opened.result?.requestState) {
  const done = await callShop('tools/call', { ...call, requestState: opened.result.requestState, inputResponses }, readOnly)
  booked = Boolean(done.result?.structuredContent)
  console.log(`   ${done.result?.content?.[0]?.text ?? why(done)}`)
}
const both = await callShop('tools/call', { ...call, arguments: { ...call.arguments, bike_id: 'L-2', name: 'Sam' } }, await tokenFor(SHOP, 'bookings:read bookings:write'))
console.log(`book_bike with both scopes:             ${both.status} ${both.result?.requestState ? 'the shop asks for the booking form' : why(both)}`)
const named = ['bookings:read', 'bookings:write'].every((scope) => opened.challenge?.match(/scope="([^"]*)"/)?.[1].split(' ').includes(scope))
console.log(`\n${opened.status === 403 && both.result?.requestState && named ? 'FIXED: booking needs bookings:write, and the 403 says so.'
  : opened.status === 403 && both.result?.requestState ? 'NOT YET: the shop refuses the access token, and the 403 does not name both scopes.'
  : opened.status === 403 ? 'NOT YET: the shop refuses an access token with both scopes too.'
  : booked ? 'BROKEN: an access token that allows only reading made a booking. Run "npm run seed" to remove it.'
  : !refusal?.includes('already booked') ? `NOT YET: the shop made no booking, but it answered ${opened.status}. Rule 2 requires a 403 that names both scopes.`
  : 'The bike was already booked, so this run shows nothing. Run "npm run seed" and try again.'}`)
