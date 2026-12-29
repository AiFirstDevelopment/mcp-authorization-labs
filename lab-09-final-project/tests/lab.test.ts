// Lab 9. cancel_booking, from its rules alone.
import { expect, test } from 'vitest'
import { bookingsOn } from '../src/shop.ts'
import { FORM, makeCall, memoryShop, SAMS_BIKE, token } from './helpers.ts'

const ALL = 'bookings:read bookings:write bookings:cancel'
const cancel = (booking_id: number) => ({ name: 'cancel_booking', arguments: { booking_id } })
async function booked() {
  const shop = memoryShop()
  const call = makeCall(shop)
  const rider = await token({ scope: ALL })
  const { result } = await call('tools/call', SAMS_BIKE, rider)
  const done = await call('tools/call', { ...SAMS_BIKE, requestState: result.requestState, inputResponses: FORM }, rider)
  const names = () => bookingsOn(shop.db, '2027-03-06').map((b) => b.name)
  return { call, id: done.result.structuredContent.booking_id as number, names }
}

test('is listed as a tool that destroys data', async () => {
  const { result } = await makeCall()('tools/list', {}, await token())
  const tool = result.tools.find((t: { name: string }) => t.name === 'cancel_booking')
  expect(tool?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true })
})
test('refuses an access token without bookings:cancel, and names the scopes it needs', async () => {
  const { call, id, names } = await booked()
  const r = await call('tools/call', cancel(id), await token({ scope: 'bookings:read bookings:write' }))
  expect(r.status).toBe(403)
  expect(r.challenge?.match(/scope="([^"]*)"/)?.[1].split(' ').sort()).toEqual(['bookings:cancel', 'bookings:read'])
  expect(names()).toContain('Sam')
})
test('cancels the user\'s own booking', async () => {
  const { call, id, names } = await booked()
  expect((await call('tools/call', cancel(id), await token({ scope: ALL }))).result.structuredContent).toEqual({ booking_id: id, cancelled: true })
  expect(names()).not.toContain('Sam')
})
test('refuses another user\'s booking and leaves it', async () => {
  const { call, id, names } = await booked()
  expect((await call('tools/call', cancel(id), await token({ scope: ALL, sub: 'sam' }))).result.isError).toBe(true)
  expect(names()).toContain('Sam')
})
test('gives the same answer for another user\'s booking and for one that does not exist', async () => {
  const { call, id } = await booked()
  const other = await token({ scope: ALL, sub: 'sam' })
  const text = async (n: number) => (await call('tools/call', cancel(n), other)).result.content[0].text.replace(/\d+/g, 'N')
  expect(await text(id)).toBe(await text(9999))
})
test('refuses to cancel a booking that no signed-in user made', async () => {
  const shop = memoryShop()
  const [seeded] = bookingsOn(shop.db, '2027-03-06')
  expect((await makeCall(shop)('tools/call', cancel(seeded.id), await token({ scope: ALL }))).result.isError).toBe(true)
})
