// Says whether this machine is ready for the labs, and what to do about anything that is not.
import { execFileSync } from 'node:child_process'
import { createConnection } from 'node:net'

let ready = true
const ok = (text) => console.log(`ok       ${text}`)
const bad = (text, fix) => { ready = false; console.log(`PROBLEM  ${text}\n         ${fix}`) }
const run = (...args) => { try { return execFileSync(args[0], args.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return undefined } }
const inUse = (port) => new Promise((done) => {
  const socket = createConnection({ port, host: 'localhost' })
  socket.once('connect', () => { socket.destroy(); done(true) })
  socket.once('error', () => done(false))
})
const answers = async (url, test) => { try { return await test(await fetch(url, { signal: AbortSignal.timeout(3000) })) } catch { return false } }

// The program on the port runs in a lab's folder, so it is a lab's program. In lab 1 the shop has no protected resource metadata document yet.
const runsInLab = (port) => {
  const pid = run('lsof', '-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t')?.split('\n')[0]
  return Boolean(pid && run('lsof', '-a', '-p', pid, '-d', 'cwd', '-Fn')?.includes(`\nn${import.meta.dirname}/lab-`))
}

const [major, minor] = process.versions.node.split('.').map(Number)
if (major > 22 || (major === 22 && minor >= 18)) ok(`Node ${process.versions.node}`)
else bad(`Node ${process.versions.node} is too old: the labs need 22.18 or later.`, 'Install Node 22 from https://nodejs.org, or run "nvm install" in this folder if you use nvm.')

if (run('docker', 'info', '--format', '{{.ServerVersion}}')) ok('Docker is running')
else bad('Docker is not running, or is not installed.', 'Start Docker Desktop, wait until it says it is running, and check again.')

if (!(await inUse(8080))) ok('port 8080 is free for Keycloak')
else if (run('docker', 'ps', '--filter', 'name=^mcp-labs-keycloak$', '--format', '{{.Names}}')) ok("port 8080: the lab's Keycloak is running")
else bad('Another program is using port 8080, which Keycloak needs.', 'Run "lsof -nP -iTCP:8080 -sTCP:LISTEN" to see which one, and stop it.')

if (!(await inUse(8000))) ok('port 8000 is free for the bike shop')
else if (runsInLab(8000) || await answers('http://localhost:8000/.well-known/oauth-protected-resource/mcp', async (r) => (await r.json()).resource_name === 'Bike shop')) ok('port 8000: the bike shop is running')
else bad('Port 8000, which the bike shop needs, is in use.', 'If a lab\'s shop is running, stop the shop with Ctrl+C. Otherwise run "lsof -nP -iTCP:8000 -sTCP:LISTEN" to see which program uses the port, and stop it.')

for (const [port, what] of [[8001, 'the deposits service in lab 8'], [8976, 'your client in labs 2 to 9']]) {
  if (!(await inUse(port))) ok(`port ${port} is free for ${what}`)
  else if (runsInLab(port)) ok(`port ${port}: ${what} is running`)
  else bad(`Port ${port}, which ${what} needs, is in use.`, `If a lab's program is using the port, stop that program with Ctrl+C. Otherwise run "lsof -nP -iTCP:${port} -sTCP:LISTEN" to see which program uses the port, and stop it.`)
}

console.log(ready ? '\nReady.' : '\nFix the problems above, then run "npm run check" again.')
process.exit(ready ? 0 : 1)
