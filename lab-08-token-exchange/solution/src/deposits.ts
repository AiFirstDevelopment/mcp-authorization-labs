// The shop's client for the deposits service, a separate API with its own audience. The shop never sends the
// user's access token there. It exchanges that access token at Keycloak (RFC 8693) for one issued for the deposits service.
import { ISSUER } from './auth.ts'

export const DEPOSITS_URL = 'http://localhost:8001/deposits'
export const SHOP_CLIENT_ID = 'http://localhost:8000/mcp'
export type Deposit = { day: string; dollars: number }
export type DepositsClient = (userToken: string) => Promise<Deposit[]>

export async function exchangeToken(userToken: string, send: typeof fetch = fetch): Promise<string> {
  const res = await send(`${ISSUER}/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
      client_id: SHOP_CLIENT_ID,
      client_secret: process.env.SHOP_CLIENT_SECRET ?? '',
      subject_token: userToken,
      subject_token_type: 'urn:ietf:params:oauth:token-type:access_token',
      audience: DEPOSITS_URL,
      scope: 'deposits:read',
    }),
  })
  if (!res.ok) throw new Error(`Keycloak refused the exchange: ${res.status} ${await res.text()}`)
  return ((await res.json()) as { access_token: string }).access_token
}

export async function depositsOf(userToken: string, send: typeof fetch = fetch): Promise<Deposit[]> {
  const token = await exchangeToken(userToken, send)
  const res = await send(DEPOSITS_URL, { headers: { authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`The deposits service refused the request: ${res.status}`)
  return ((await res.json()) as { deposits: Deposit[] }).deposits
}
