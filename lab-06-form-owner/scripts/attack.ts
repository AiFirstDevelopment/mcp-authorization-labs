// The shop's chat assistant, with a bug. Sam and the rider book at the same time, and Sam's answers go out with the rider's form.
import { SHOP, tokenFor, type User } from '../../shared/keycloak.ts'
import { callShop } from '../../shared/shop.ts'

const SCOPES = 'bookings:read bookings:write'
type Waiting = { name: string; arguments: { bike_id: string; day: string; name: string }; requestState: string }

// The bug: one variable holds the waiting booking, and every customer shares the variable.
let waiting: Waiting | undefined

// A customer asks for a bike. The shop sends a form, and the assistant keeps the booking until the customer answers.
async function ask(user: User, bike_id: string, name: string) {
  const call = { name: 'book_bike', arguments: { bike_id, day: '2027-03-06', name } }
  const { result } = await callShop('tools/call', call, await tokenFor(SHOP, SCOPES, user))
  if (!result?.requestState) {
    console.log(`${result?.content?.[0]?.text}\nRun "npm run seed" and try again.`)
    process.exit(2)
  }
  waiting = { ...call, requestState: result.requestState as string }
  console.log(`${user} asks for ${bike_id} and gets a form.`)
}

// A customer answers. The assistant sends the waiting booking with this customer's answers and access token.
async function answer(user: User, height_cm: number) {
  const inputResponses = { booking: { action: 'accept', content: { height_cm, accept_deposit: true } } }
  const reply = await callShop('tools/call', { ...waiting!, inputResponses }, await tokenFor(SHOP, SCOPES, user))
  console.log(`${user} answers: ${reply.error ? `${reply.error.code} ${reply.error.message}` : reply.result?.content?.[0]?.text}`)
  return reply
}

await ask('sam', 'M-4', 'Sam')
await ask('rider', 'M-3', 'Rider')
const other = await answer('sam', 178)
const own = await answer('rider', 172)

console.log(`\n${other.error && own.result?.structuredContent ? 'FIXED: only the user who opened the form can finish it.'
  : other.error ? 'NOT YET: the shop refuses the form from its own user too.'
  : 'BROKEN: sam finished a form that rider opened.'} Run "npm run seed" before the next run.`)
