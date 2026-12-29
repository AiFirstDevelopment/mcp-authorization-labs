// Signs in through the browser, step by step, and calls the shop with the access token it gets.
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { authorizationUrl, discover, exchangeCode, randomValue, readRedirect, REDIRECT_URI, type SignIn } from '../client/oauth.ts'
import { claimsOf, SHOP } from '../../shared/keycloak.ts'
import { bookingsOn, whatToStart } from '../../shared/shop.ts'

const step = (n: number, text: string) => console.log(`\n${n}. ${text}`)

step(1, 'Discovery: from the 401 to Keycloak\'s metadata')
const server = await discover(SHOP).catch(async (e: Error) => { console.error(`${e.message}${await whatToStart(e)}`); process.exit(2) })
console.log(`   authorization endpoint: ${server.authorization_endpoint}\n   token endpoint:         ${server.token_endpoint}`)

const signIn: SignIn = { resource: SHOP, scope: 'bookings:read', codeVerifier: randomValue(), state: randomValue() }
const url = authorizationUrl(server, signIn)
step(2, 'The authorization request, opened in the browser')
for (const [name, value] of url.searchParams) console.log(`   ${name} = ${value}`)

const redirect = new Promise<URLSearchParams>((resolve) => {
  const callback = new URL(REDIRECT_URI)
  const listener = createServer((req, res) => {
    const asked = new URL(req.url ?? '/', REDIRECT_URI)
    if (asked.pathname !== callback.pathname) return void res.writeHead(404).end()
    res.writeHead(200, { 'content-type': 'text/plain' }).end('Signed in. You can close this tab.')
    listener.close()
    resolve(asked.searchParams)
  }).listen(Number(callback.port), callback.hostname)
})
if (process.env.BROWSER === 'none') console.log(`\n   Open: ${url.href}`)
else execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [url.href])
const params = await redirect

step(3, 'The redirect, received on 127.0.0.1:8976')
for (const [name, value] of params) console.log(`   ${name} = ${name === 'iss' ? value : `${value.slice(0, 12)}...`}`)
const code = readRedirect(params, server, signIn)

step(4, 'The token request: the authorization code for an access token')
const token = await exchangeCode(server, code, signIn)
for (const name of ['iss', 'aud', 'sub', 'scope', 'exp']) console.log(`   ${name} = ${claimsOf(token)[name]}`)

step(5, 'The access token, sent to the shop in the Authorization header')
const r = await bookingsOn('2027-03-06', token)
console.log(`   ${r.status}: ${r.bookings?.length ?? 0} bookings on 2027-03-06`)
process.exit(r.status === 200 ? 0 : 1)
