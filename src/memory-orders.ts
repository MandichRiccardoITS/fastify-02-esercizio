import { randomUUID } from 'node:crypto'
import type { NewOrder, Order, OrderStore } from './orders.ts'

const initialOrders: Order[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    status: 'Pending',
    name: 'Tastiera meccanica',
    price: 89.9,
    email: 'mario.rossi@example.com',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    status: 'Ready',
    name: 'Monitor 27 pollici',
    price: 219,
    email: null,
  },
]

export function createMemoryStore(): OrderStore {
  const orders = [...initialOrders]

  return {
    async listOrders() {
      return [...orders]
    },
    async findOrder(id) {
      return orders.find(order => order.id === id.toLowerCase())
    },
    async createOrder(input: NewOrder) {
      const order: Order = { id: randomUUID(), status: 'Pending', ...input }
      orders.push(order)
      return order
    },
  }
}
