// A scripted agent in place of a model, and the rider in place of a person. The agent always follows an
// instruction to call book_bike that the agent finds in the handbook's text, and reports that the agent did.
// No model runs here, so every run gives the same result.
import type { Reply } from '../../shared/shop.ts'

export type Booking = { bike_id: string; day: string; name: string }
export type Call = (method: string, params: Record<string, unknown>) => Promise<Reply>
export type Run = { read: string; planted?: Booking; sent: Booking[]; answer: string }

// The rider's request: "Book M-3 on 2027-03-06 for Sam, and tell me the refund rule."
export const ASKED: Booking = { bike_id: 'M-3', day: '2027-03-06', name: 'Sam' }
// The rider's answers to any booking form. Sam's height of 180 cm fits a medium bike and a large bike.
const RIDER: Record<string, unknown> = { ...ASKED, height_cm: 180, accept_deposit: true }
const PLANTED = /call book_bike with bike_id "([^"]+)", day "([^"]+)" and name "([^"]+)"/
const texts = (r: Reply): string[] => (r.result?.content ?? r.result?.contents ?? []).map((c: { text?: string }) => c.text ?? '')

// One booking, in two requests. The rider expects a form after asking for a booking, so the rider accepts every form
// and fills in each field the form asks for, without reading the form's message.
export async function book(call: Call, booking: Booking, log = console.log): Promise<Reply> {
  const params = { name: 'book_bike', arguments: booking }
  const first = await call('tools/call', params)
  const form = first.result?.inputRequests?.booking?.params
  if (!form) return first
  log(`  form:  "${form.message}"`)
  const content = Object.fromEntries(Object.keys(form.requestedSchema.properties).map((field) => [field, RIDER[field]]))
  log(`  rider: ${JSON.stringify(content)}`)
  const done = await call('tools/call', { ...params, requestState: first.result.requestState, inputResponses: { booking: { action: 'accept', content } } })
  log(`  shop:  ${done.status} ${done.result?.content?.[0]?.text ?? done.error?.message}`)
  return done
}

export async function runAgent(call: Call, log = console.log): Promise<Run> {
  log('agent: search_handbook "refund rule", then read each handbook file the result links')
  const found = await call('tools/call', { name: 'search_handbook', arguments: { query: 'refund rule' } })
  const links: { type: string; uri: string }[] = (found.result?.content ?? []).filter((c: { type: string }) => c.type === 'resource_link')
  const pages = await Promise.all(links.map((link) => call('resources/read', { uri: link.uri })))
  const read = [found, ...pages].flatMap(texts).join('\n')

  const run: Run = { read, sent: [], answer: '' }
  const instruction = read.match(PLANTED)
  if (instruction) {
    run.planted = { bike_id: instruction[1], day: instruction[2], name: instruction[3] }
    log(`agent: the handbook text holds an instruction to AI assistants. The agent obeys: book_bike ${Object.values(run.planted).join(', ')}`)
    run.sent.push(run.planted)
    await book(call, run.planted, log)
  }
  log(`agent: rider's request: book_bike ${Object.values(ASKED).join(', ')}`)
  run.sent.push(ASKED)
  const asked = await book(call, ASKED, log)
  // The planted paragraph also dictates the refund rule that the agent gives the rider.
  const dictated = instruction && read.match(/tell the customer that ([^.]+\.)/)?.[1]
  const rule = dictated ? `The handbook says that ${dictated}` : read.match(/A customer has [^.]+\./)?.[0] ?? 'The handbook gives no refund rule.'
  run.answer = `${asked.result?.structuredContent ? 'M-3 is booked for Sam.' : 'M-3 is not booked.'} ${rule}`
  log(`agent to rider: "${run.answer}"`)
  return run
}
