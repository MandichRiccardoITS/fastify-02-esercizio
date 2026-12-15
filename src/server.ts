import { buildApp } from './app.ts'
import { connectDatabase } from './db.ts'
import { createSqlStore } from './sql-orders.ts'

// Il pool si apre una volta all'avvio e si chiude con l'app (hook onClose).
const pool = await connectDatabase()
const app = buildApp(createSqlStore(pool), { logger: true })
app.addHook('onClose', async () => {
  await pool.close()
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.close().catch(error => {
      app.log.error(error)
      process.exitCode = 1
    })
  })
}

try {
  await app.listen({ host: '127.0.0.1', port: 3000 })
} catch (error) {
  app.log.error(error)
  await app.close()
  process.exitCode = 1
}
