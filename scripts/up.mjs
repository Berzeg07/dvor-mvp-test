/**
 * Postgres, Redis, migrations and seed. Apps start from the `start` script after this exits.
 */
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const isWin = process.platform === 'win32'
const containers = ['dvor-postgres', 'dvor-redis']

function run(command, args, env = process.env, shell = false) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    shell,
    env,
  })
  const code = result.status ?? 1
  if (code !== 0) process.exit(code)
}

function health(name) {
  const result = spawnSync(
    'docker',
    [
      'inspect',
      '--format',
      '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}',
      name,
    ],
    { cwd: root, encoding: 'utf8' },
  )
  return (result.stdout ?? '').trim()
}

console.log('[up] env…')
run(process.execPath, [join(root, 'scripts', 'ensure-env.mjs')])

console.log('[up] postgres and redis…')
run(process.execPath, [join(root, 'scripts', 'docker-up.mjs')])

const deadline = Date.now() + 120_000
let ready = false
while (Date.now() < deadline) {
  const statuses = containers.map((name) => `${name}=${health(name) || 'missing'}`)
  if (statuses.every((line) => line.endsWith('=healthy'))) {
    ready = true
    break
  }
  console.log(`[up] waiting ${statuses.join(', ')}`)
  await sleep(2000)
}

if (!ready) {
  console.error('[up] postgres or redis did not become healthy in 120s')
  process.exit(1)
}

const env = { ...process.env }
delete env.DATABASE_URL

console.log('[up] prisma client…')
run('pnpm', ['db:generate'], env, isWin)
console.log('[up] migrations…')
run('pnpm', ['db:migrate:deploy'], env, isWin)
console.log('[up] seed…')
run('pnpm', ['db:seed'], env, isWin)
console.log('[up] database ready')
