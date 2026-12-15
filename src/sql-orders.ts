import { randomUUID } from 'node:crypto'
import sql from 'mssql'
import type { ConnectionPool } from 'mssql'
import type { NewOrder, Order, OrderStatus, OrderStore } from './orders.ts'

type OrderRow = {
  Id: string
  Status: OrderStatus
  Name: string
  Price: number
  Email: string | null
}

const columns = 'Id, Status, Name, Price, Email'

function toOrder(row: OrderRow): Order {
  return {
    // SQL Server restituisce gli uniqueidentifier in maiuscolo.
    id: row.Id.toLowerCase(),
    status: row.Status,
    name: row.Name,
    price: Number(row.Price),
    email: row.Email,
  }
}

export function createSqlStore(pool: ConnectionPool): OrderStore {
  return {
    async listOrders() {
      const result = await pool
        .request()
        .query<OrderRow>(`SELECT ${columns} FROM dbo.Orders ORDER BY Name, Id`)
      return result.recordset.map(toOrder)
    },

    async findOrder(id) {
      const result = await pool
        .request()
        .input('id', sql.UniqueIdentifier, id)
        .query<OrderRow>(`SELECT ${columns} FROM dbo.Orders WHERE Id = @id`)
      const row = result.recordset[0]
      return row ? toOrder(row) : undefined
    },

    async createOrder(input: NewOrder) {
      const order: Order = { id: randomUUID(), status: 'Pending', ...input }
      // INSERT parametrizzato: i valori non vengono mai concatenati nella query.
      await pool
        .request()
        .input('id', sql.UniqueIdentifier, order.id)
        .input('status', sql.VarChar(7), order.status)
        .input('name', sql.NVarChar(100), order.name)
        .input('price', sql.Decimal(10, 2), order.price)
        .input('email', sql.NVarChar(254), order.email)
        .query(
          `INSERT INTO dbo.Orders (${columns})
           VALUES (@id, @status, @name, @price, @email)`,
        )
      return order
    },
  }
}
