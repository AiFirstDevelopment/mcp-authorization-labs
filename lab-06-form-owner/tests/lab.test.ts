// Lab 6. A booking form can be finished only by the user who opened it.
import { expect, test } from 'vitest'
import { FORM, makeCall, SAMS_BIKE, token } from './helpers.ts'

const scope = 'bookings:read bookings:write'
async function open(sub: string) {
  const call = makeCall()
  const { result } = await call('tools/call', SAMS_BIKE, await token({ scope, sub }))
  const finish = async (as: string) => call('tools/call', { ...SAMS_BIKE, requestState: result.requestState, inputResponses: FORM }, await token({ scope, sub: as }))
  return finish
}

test('refuses the form from another user', async () => {
  const finish = await open('rider')
  expect((await finish('sam')).error?.code).toBe(-32602)
})
test('accepts the form from its own user, after another user tried', async () => {
  const finish = await open('rider')
  await finish('sam')
  expect((await finish('rider')).result?.structuredContent).toMatchObject({ bike_id: 'M-3' })
})
test('accepts the form with a newer token of the same user', async () => {
  const call = makeCall()
  const { result } = await call('tools/call', SAMS_BIKE, await token({ scope }))
  const newer = await token({ scope, exp: Math.floor(Date.now() / 1000) + 900 })
  expect((await call('tools/call', { ...SAMS_BIKE, requestState: result.requestState, inputResponses: FORM }, newer)).result?.structuredContent).toBeTruthy()
})
