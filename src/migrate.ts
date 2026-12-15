import { readFile } from 'node:fs/promises'
import { connectDatabase } from './db.ts'

// schema.sql è diviso in batch dalle righe "GO" (comando di SSMS, non di T-SQL):
// il driver non le capisce, quindi eseguiamo un batch alla volta.
const script = await readFile(new URL('../schema.sql', import.meta.url), 'utf8')
const batches = script
  .split(/^[ \t]*GO[ \t]*\r?$/gim)
  .map(batch => batch.trim())
  .filter(batch => batch.length > 0)

const pool = await connectDatabase()
try {
  for (const [index, batch] of batches.entries()) {
    await pool.request().batch(batch)
    console.log(`Batch ${index + 1}/${batches.length} eseguito`)
  }
  console.log('Migrazione completata')
} finally {
  await pool.close()
}
