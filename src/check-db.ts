import { connectDatabase } from './db.ts'

const pool = await connectDatabase()
try {
  const result = await pool.request().query('SELECT 1 AS ok')
  console.log(result.recordset[0])
} finally {
  await pool.close()
}
