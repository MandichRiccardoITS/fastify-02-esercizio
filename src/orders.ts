export type OrderStatus = 'Pending' | 'Ready'

export type Order = {
  id: string
  status: OrderStatus
  name: string
  price: number
  email: string | null
}

// Dati che arrivano dal form: id e stato li decide il server.
export type NewOrder = {
  name: string
  price: number
  email: string | null
}

export type OrderStore = {
  listOrders(): Promise<Order[]>
  findOrder(id: string): Promise<Order | undefined>
  createOrder(input: NewOrder): Promise<Order>
}
