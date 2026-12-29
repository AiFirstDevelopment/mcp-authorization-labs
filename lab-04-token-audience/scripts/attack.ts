// The attack. A user signed in at Keycloak to use Ride Reviews, another service that uses the same Keycloak, so Ride Reviews
// holds an access token issued for that user. This script plays Ride Reviews and sends that access token to the shop.
import { claimsOf, REVIEWS, SHOP, tokenFor } from '../../shared/keycloak.ts'
import { bookingsOn, why } from '../../shared/shop.ts'

async function send(label: string, resource: string) {
  const token = await tokenFor(resource)
  console.log(`${label}\n${JSON.stringify(claimsOf(token), null, 2).replace(/^/gm, '   ')}`)
  const r = await bookingsOn('2027-03-06', token)
  console.log(`   The shop answered ${r.status} ${why(r)}`)
  for (const b of r.bookings ?? []) console.log(`   ${b.bike_id}  ${b.name}`)
  return { status: r.status, read: Boolean(r.bookings?.length) }
}
const attack = await send('1. The access token Ride Reviews holds', REVIEWS)
const own = await send('\n2. An access token for the shop', SHOP)
console.log(`\n${attack.status === 401 && own.status === 200 ? 'FIXED: the shop refuses the other service\'s access token and accepts its own.'
  : attack.status === 401 ? 'NOT YET: the shop refuses every access token, including its own.'
  : attack.read ? 'BROKEN: Ride Reviews read the names of the shop\'s customers.'
  : `NOT YET: Ride Reviews read no names, but the shop answered ${attack.status}. The shop must answer 401 to an access token issued for another service.`}`)
