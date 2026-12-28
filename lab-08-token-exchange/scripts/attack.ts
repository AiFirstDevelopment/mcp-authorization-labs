// Asks the shop for two users' deposits. The deposits service prints every request it gets in its own terminal.
import { SHOP, tokenFor } from '../../shared/keycloak.ts'
import { callShop } from '../../shared/shop.ts'

const list = async (user: 'rider' | 'sam') => {
  const r = await callShop('tools/call', { name: 'my_deposits', arguments: {} }, await tokenFor(SHOP, 'bookings:read', user))
  console.log(`${user}: ${r.result?.content?.[0]?.text}`)
  return r.result?.structuredContent?.deposits?.length as number | undefined
}
const [rider, sam] = [await list('rider'), await list('sam')]
console.log(`\n${rider === 1 && sam === 2 ? 'FIXED: each user sees only their own deposits, and no user\'s token left the shop.'
  : 'BROKEN: the shop sent the user\'s token to the deposits service, or got no token for that service.'}`)
