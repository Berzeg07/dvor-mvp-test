import { config } from 'dotenv'
import { resolve } from 'node:path'

config({ path: resolve(process.cwd(), '../../.env') })
config()

process.env.DATABASE_URL ??= 'postgresql://dvor:dvor@localhost:5542/dvor?schema=public'
process.env.JWT_SECRET ??= 'change-me-in-production-min-16'
process.env.REDIS_URL ??= 'redis://localhost:6489'
process.env.NODE_ENV ??= 'test'
