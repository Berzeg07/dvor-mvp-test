import { buildServer } from './app.js'
import { env } from './config/env.js'
import { redis } from './lib/redis.js'

async function main() {
  const app = await buildServer()

  try {
    await redis.connect()
  } catch (error) {
    app.log.error({ err: error }, 'Redis is required; failed to connect')
    process.exit(1)
  }

  await app.listen({
    host: env.SERVER_HOST,
    port: env.SERVER_PORT,
  })
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
