// The attack: write an access token yourself, sign it with a key you just made, and send it to the shop.
import { generateKeyPair, SignJWT } from 'jose'
import { ISSUER, SHOP, tokenFor } from '../../shared/keycloak.ts'
import { bookingsOn, why } from '../../shared/shop.ts'

const { privateKey } = await generateKeyPair('RS256')
const forged = await new SignJWT({ iss: ISSUER, aud: SHOP, sub: 'nobody', azp: 'attacker', scope: 'bookings:read bookings:write' })
  .setProtectedHeader({ alg: 'RS256' }).setIssuedAt().setExpirationTime('1h').sign(privateKey)

const attack = await bookingsOn('2027-03-06', forged)
console.log(`An access token the attacker signed: ${attack.status} ${why(attack)}`)
for (const b of attack.bookings ?? []) console.log(`   ${b.bike_id}  ${b.name}`)
const genuine = await bookingsOn('2027-03-06', await tokenFor())
console.log(`An access token Keycloak signed:     ${genuine.status} ${why(genuine)}`)
console.log(`\n${attack.status === 401 && genuine.status === 200 ? 'FIXED: the shop accepts only an access token that Keycloak signed.'
  : attack.status === 401 ? 'NOT YET: the shop refuses every access token, including Keycloak\'s.'
  : 'BROKEN: anyone can write an access token the shop accepts.'}`)
