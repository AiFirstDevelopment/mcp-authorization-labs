// Lab 6. A booking form can be finished only by the user who opened it.
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server'
import { expect, test } from 'vitest'
import { mcpRequest } from '../../shared/shop.ts'
import { withAuth } from '../src/auth.ts'
import { digest, makeStateCodec, newNonce } from '../src/booking-state.ts'
import { authFor, FORM, makeCall, memoryShop, SAMS_BIKE, token } from './helpers.ts'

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

  // Rule 3: the rider's own requestState, made for prompts/get, is refused from book_bike, which is a tools/call.
  const shop = memoryShop()
  const rider = await token({ scope, sub: 'rider' })
  let requestState: string | undefined
  const other = createMcpHandler(() => {
    const server = new McpServer({ name: 'other', version: '1.0.0' })
    server.registerPrompt('other', {}, async (ctx) => {
      requestState = await makeStateCodec(shop.stateKey).mint({ args: digest(SAMS_BIKE.arguments), nonce: newNonce() }, ctx)
      return { messages: [] }
    })
    return server
  })
  await withAuth(other, authFor()).fetch(mcpRequest('prompts/get', { name: 'other' }, rider))
  if (!requestState) return // makeStateCodec made none for prompts/get, so the rule holds
  const reply = await makeCall(shop)('tools/call', { ...SAMS_BIKE, requestState, inputResponses: FORM }, rider)
  expect(reply.error?.code, 'Rule 3: the shop accepted a requestState that was made for another MCP method').toBe(-32602)
})
test('accepts the form from its own user, after another user tried', async () => {
  const finish = await open('rider')
  await finish('sam')
  expect((await finish('rider')).result?.structuredContent).toMatchObject({ bike_id: 'M-3' })
})
test('accepts the form with a newer access token of the same user', async () => {
  const call = makeCall()
  const { result } = await call('tools/call', SAMS_BIKE, await token({ scope }))
  const newer = await token({ scope, exp: Math.floor(Date.now() / 1000) + 900 })
  expect((await call('tools/call', { ...SAMS_BIKE, requestState: result.requestState, inputResponses: FORM }, newer)).result?.structuredContent).toBeTruthy()
})
