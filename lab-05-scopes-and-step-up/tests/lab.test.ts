// Lab 5. Booking needs the scope bookings:write; reading does not.
import { expect, test } from 'vitest'
import { bookingsOn } from '../src/shop.ts'
import { FORM, makeCall, memoryShop, SAMS_BIKE, token } from './helpers.ts'

const BOTH = 'bookings:read bookings:write'

test('refuses to book with bookings:read alone', async () => {
  const r = await makeCall()('tools/call', SAMS_BIKE, await token())
  expect(r.status).toBe(403)
  expect(r.challenge).toContain('error="insufficient_scope"')
})
test('names both scopes in the challenge', async () => {
  expect((await makeCall()('tools/call', SAMS_BIKE, await token())).challenge?.match(/scope="([^"]*)"/)?.[1].split(' ').sort()).toEqual(BOTH.split(' '))
})
test('writes nothing when it refuses', async () => {
  const shop = memoryShop()
  await makeCall(shop)('tools/call', SAMS_BIKE, await token())
  expect(bookingsOn(shop.db, '2027-03-06').map((b) => b.name)).not.toContain('Sam')
})
test('books with both scopes', async () => {
  const call = makeCall()
  const accessToken = await token({ scope: BOTH })
  const { result } = await call('tools/call', SAMS_BIKE, accessToken)
  const done = await call('tools/call', { ...SAMS_BIKE, requestState: result.requestState, inputResponses: FORM }, accessToken)
  expect(done.result.structuredContent).toMatchObject({ bike_id: 'M-3', name: 'Sam' })
})
test('still checks availability with bookings:read alone', async () => {
  const r = await makeCall()('tools/call', { name: 'check_availability', arguments: { day: '2027-03-06', size: 'medium' } }, await token())
  expect(r.result.structuredContent.free).toHaveLength(2)
})
