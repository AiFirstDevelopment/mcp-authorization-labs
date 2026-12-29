// The attack: ask the shop for its bookings with no Authorization header.
import { bookingsOn, callShop } from '../../shared/shop.ts'

const r = await bookingsOn('2027-03-06')
console.log(`A request with no Authorization header: ${r.status}`)
for (const b of r.bookings ?? []) console.log(`   ${b.bike_id}  ${b.name}`)

const url = (await callShop('tools/list')).challenge?.match(/resource_metadata="([^"]*)"/)?.[1]
const document = url ? await fetch(url).then((res) => (res.ok ? res.json() : undefined)) : undefined
if (r.status === 401) {
  console.log(`\nThe 401 names a metadata document: ${url ?? 'no'}`)
  if (document) console.log(JSON.stringify(document, null, 2))
}
const fixed = r.status === 401 && document?.authorization_servers?.length > 0 && document?.scopes_supported?.includes('bookings:read')
console.log(`\n${fixed ? 'FIXED: the shop refuses the request and says where to sign in.'
  : r.status === 401 && document ? 'NOT YET: the metadata document does not name the authorization server and the scope bookings:read.'
  : r.status === 401 ? 'NOT YET: the shop refuses the request, but a client cannot find the authorization server.'
  : 'BROKEN: anyone can read the names of the shop\'s customers.'}`)
