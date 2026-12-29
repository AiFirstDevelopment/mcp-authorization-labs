// One MCP request to the bike shop, sent with fetch so that every header is in view.
import { SHOP } from './keycloak.ts'

export type Reply = { status: number; challenge: string | null; result?: any; error?: { code: number; message: string } }

export function mcpRequest(method: string, params: Record<string, unknown>, token?: string): Request {
  const name = params.name ?? params.uri
  return new Request(SHOP, {
    method: 'POST',
    headers: {
      'content-type': 'application/json', accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2026-07-28', 'mcp-method': method,
      ...(name ? { 'mcp-name': String(name) } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: {
      'io.modelcontextprotocol/protocolVersion': '2026-07-28',
      'io.modelcontextprotocol/clientInfo': { name: 'lab', version: '1.0.0' },
      'io.modelcontextprotocol/clientCapabilities': { elicitation: { form: {} } },
    } } }),
  })
}

export async function readReply(res: Response): Promise<Reply> {
  const text = await res.text()
  const json = text.startsWith('{') ? text : text.split('\n').find((l) => l.startsWith('data: {'))?.slice(6)
  const body = json ? JSON.parse(json) : {}
  return { status: res.status, challenge: res.headers.get('www-authenticate'), result: body.result, error: typeof body.error === 'object' ? body.error : undefined }
}

export async function callShop(method: string, params: Record<string, unknown> = {}, token?: string): Promise<Reply> {
  // The shop is away for a moment each time a saved file restarts it, so try for three seconds.
  for (let i = 0; i < 12; i++) {
    const res = await fetch(mcpRequest(method, params, token)).catch(() => undefined)
    if (res) return readReply(res)
    await new Promise((r) => setTimeout(r, 250))
  }
  console.error('The bike shop is not answering on port 8000. Run "npm start" in another terminal and try again.')
  process.exit(2)
}

// After discover fails: the program to start, when a connection failed. Any other error gets no hint.
export async function whatToStart(e: Error): Promise<string> {
  if (e.message !== 'fetch failed') return ''
  const shopAnswers = await fetch(SHOP).then(() => true, () => false)
  return shopAnswers ? '\nIs Keycloak running (npm run keycloak:up)?' : '\nIs the shop running (npm start)?'
}

export const why = (r: Reply) => r.challenge?.match(/error_description="((?:[^"\\]|\\.)*)"/)?.[1].replace(/\\(.)/g, '$1') ?? r.error?.message ?? ''

export async function bookingsOn(day: string, token?: string) {
  const r = await callShop('resources/read', { uri: `bookings://${day}` }, token)
  return { ...r, bookings: r.result ? (JSON.parse(r.result.contents[0].text).bookings as { bike_id: string; name: string }[]) : undefined }
}
