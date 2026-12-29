// The attack: the rider opens a booking form, and Sam sends it back with Sam's own access token.
import { SHOP, tokenFor } from '../../shared/keycloak.ts'
import { callShop } from '../../shared/shop.ts'

const SCOPES = 'bookings:read bookings:write'
const call = { name: 'book_bike', arguments: { bike_id: 'M-3', day: '2027-03-06', name: 'Rider' } }
const inputResponses = { booking: { action: 'accept', content: { height_cm: 172, accept_deposit: true } } }

const opened = await callShop('tools/call', call, await tokenFor(SHOP, SCOPES, 'rider'))
const requestState = opened.result?.requestState as string | undefined
if (!requestState) {
  console.log(`${opened.result?.content?.[0]?.text}\nRun "npm run seed" and try again.`)
  process.exit(2)
}
console.log(`rider opens a form. requestState: ${requestState.slice(0, 24)}...`)
const other = await callShop('tools/call', { ...call, requestState, inputResponses }, await tokenFor(SHOP, SCOPES, 'sam'))
console.log(`sam sends rider's form back:   ${other.error ? `${other.error.code} ${other.error.message}` : other.result?.content?.[0]?.text}`)
const own = await callShop('tools/call', { ...call, requestState, inputResponses }, await tokenFor(SHOP, SCOPES, 'rider'))
console.log(`rider sends the same form back: ${own.error ? `${own.error.code} ${own.error.message}` : own.result?.content?.[0]?.text}`)
console.log(`\n${other.error && own.result?.structuredContent ? 'FIXED: only the user who opened the form can finish it.'
  : other.error ? 'NOT YET: the shop refuses the form from its own user too.'
  : 'BROKEN: sam finished a form that rider opened.'} Run "npm run seed" before the next attack.`)
