/**
 * `.env` is gitignored. A fresh clone still needs the same ports and secrets
 * the Compose file and Prisma scripts expect.
 */
import { copyFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const envFile = join(root, '.env')
const example = join(root, '.env.example')

if (!existsSync(envFile)) {
  if (!existsSync(example)) {
    console.error('[env] .env.example is missing')
    process.exit(1)
  }
  copyFileSync(example, envFile)
  console.log('[env] created .env from .env.example')
}
