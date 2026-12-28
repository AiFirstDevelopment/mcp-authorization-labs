// The attack. A user signed in to Ride Reviews, another service that uses the same Keycloak, so Ride Reviews
// holds a token Keycloak issued for that user. This script plays Ride Reviews and sends that token to the shop.
import { claimsOf, REVIEWS, SHOP, tokenFor } from '../../shared/keycloak.ts'
import { bookingsOn, why } from '../../shared/shop.ts'

async function send(label: string, resource: string) {
  const token = await tokenFor(resource)
  console.log(`${label}\n${JSON.stringify(claimsOf(token), null, 2).replace(/^/gm, '   ')}`)
  const r = await bookingsOn('2027-03-06', token)
  console.log(`   The shop answered ${r.status} ${why(r)}`)
  for (const b of r.bookings ?? []) console.log(`   ${b.bike_id}  ${b.name}`)
  return r.status
}
const attack = await send('1. The token Ride Reviews holds', REVIEWS)
const own = await send('\n2. A token for the shop', SHOP)
console.log(`\n${attack === 401 && own === 200 ? 'FIXED: the shop refuses the other service\'s token and accepts its own.'
  : attack === 401 ? 'NOT YET: the shop refuses every token, including its own.'
  : 'BROKEN: Ride Reviews read the names of the shop\'s customers.'}`)
