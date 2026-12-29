// Three attacks on cancel_booking, then the right way: the rider books, and the rider cancels.
import { SHOP, tokenFor } from '../../shared/keycloak.ts'
import { callShop, why } from '../../shared/shop.ts'

const inputResponses = { booking: { action: 'accept', content: { height_cm: 172, accept_deposit: true } } }
const book = { name: 'book_bike', arguments: { bike_id: 'M-3', day: '2027-03-06', name: 'Rider' } }
const rider = await tokenFor(SHOP, 'bookings:read bookings:write bookings:cancel', 'rider')
const { result } = await callShop('tools/call', book, rider)
const booking = (await callShop('tools/call', { ...book, requestState: result?.requestState, inputResponses }, rider)).result?.structuredContent?.booking_id as number | undefined
if (!booking) { console.log('M-3 is already booked. Run "npm run seed" and try again.'); process.exit(2) }
console.log(`rider has booking ${booking}.\n`)

const cancel = async (label: string, booking_id: number, token: string) => {
  const r = await callShop('tools/call', { name: 'cancel_booking', arguments: { booking_id } }, token)
  const text = r.result?.content?.[0]?.text ?? why(r)
  console.log(`${label.padEnd(44)} ${r.status} ${text}`)
  return { status: r.status, challenge: r.challenge, text: String(text).replace(/\d+/g, 'N'), done: Boolean(r.result?.structuredContent?.cancelled) }
}
const noScope = await cancel('rider, without bookings:cancel:', booking, await tokenFor(SHOP, 'bookings:read bookings:write', 'rider'))
const sam = await tokenFor(SHOP, 'bookings:read bookings:cancel', 'sam')
const others = await cancel('sam cancels rider\'s booking:', booking, sam)
const missing = await cancel('sam cancels a booking that does not exist:', 9999, sam)
const own = await cancel('rider cancels rider\'s booking:', booking, rider)
const ok = noScope.status === 403 && !others.done && !missing.done && others.text === missing.text && own.done
  && others.status !== 403 && missing.status !== 403 // sam's access token has both scopes, so a 403 means that the tool asks for more
const named = ['bookings:read', 'bookings:cancel'].every((scope) => noScope.challenge?.match(/scope="([^"]*)"/)?.[1].split(' ').includes(scope))
console.log(`\n${ok && named ? 'DONE: cancel_booking needs its scope, and cancels only the user\'s own bookings.'
  : ok ? 'NOT YET: the 403 for the access token without bookings:cancel does not name both scopes (rule 2).'
  : 'NOT YET: read the four lines above against the rules in the README.'}`)
