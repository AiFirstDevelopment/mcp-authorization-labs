// The shop's client for the deposits service, a separate API with its own audience. It accepts only an access
// token that was issued for the deposits service.
import { ISSUER } from './auth.ts'

export const DEPOSITS_URL = 'http://localhost:8001/deposits'
export const SHOP_CLIENT_ID = 'http://localhost:8000/mcp'
export type Deposit = { day: string; dollars: number }
export type DepositsClient = (userToken: string) => Promise<Deposit[]>

export async function exchangeToken(userToken: string, send: typeof fetch = fetch): Promise<string> {
  throw new Error('TODO 1')
}

export async function depositsOf(userToken: string, send: typeof fetch = fetch): Promise<Deposit[]> {
  // TODO 2
  const token = userToken
  const res = await send(DEPOSITS_URL, { headers: { authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`The deposits service refused the request: ${res.status}`)
  return ((await res.json()) as { deposits: Deposit[] }).deposits
}
