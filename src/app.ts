import { join } from 'node:path'
import formbody from '@fastify/formbody'
import view from '@fastify/view'
import ejs from 'ejs'
import Fastify from 'fastify'
import type { FastifyReply, FastifyServerOptions } from 'fastify'
import type { OrderStore } from './orders.ts'
import {
  newOrderSchema,
  normalizeOrderBody,
  orderIdSchema,
  toFieldErrors,
  toFormValues,
  validateOrderFields,
} from './order-schema.ts'

type OrderParams = { id: string }
type OrderBody = { name?: string; price?: number | string; email?: string }

const priceFormat = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })

function renderError(reply: FastifyReply, status: number, title: string, message: string) {
  return reply.code(status).viewAsync('error.ejs', { title, status, message })
}

export function buildApp(store: OrderStore, options: FastifyServerOptions = {}) {
  const app = Fastify(options)

  // Legge i body application/x-www-form-urlencoded inviati dai form HTML.
  app.register(formbody)

  app.register(view, {
    engine: { ejs },
    root: join(import.meta.dirname, '..', 'views'),
    layout: 'layout.ejs',
    defaultContext: { formatPrice: (value: number) => priceFormat.format(value) },
  })

  app.get('/health', async () => ({ status: 'ok' }))

  app.get('/', async (_request, reply) => reply.redirect('/orders'))

  app.get('/orders', async (_request, reply) => {
    const orders = await store.listOrders()
    return reply.viewAsync('orders/list.ejs', { title: 'Ordini', orders })
  })

  app.get('/orders/new', async (_request, reply) =>
    reply.viewAsync('orders/new.ejs', {
      title: 'Nuovo ordine',
      values: { name: '', price: '', email: '' },
      errors: {},
    }),
  )

  app.post<{ Body: OrderBody }>(
    '/orders',
    {
      // 1. normalizza, 2. valida con lo schema, 3. se non valido il handler
      // riceve request.validationError invece di una risposta 400 automatica.
      preValidation: async request => normalizeOrderBody(request.body),
      schema: { body: newOrderSchema },
      attachValidation: true,
    },
    async (request, reply) => {
      const manualErrors = validateOrderFields(request.body)
      const schemaErrors = toFieldErrors(request.validationError)
      const errors = { ...schemaErrors, ...manualErrors }
      if (Object.keys(errors).length > 0) {
        return reply.code(400).viewAsync('orders/new.ejs', {
          title: 'Nuovo ordine',
          values: toFormValues(request.body),
          errors,
        })
      }

      const { name, price, email } = request.body
      const order = await store.createOrder({
        name: String(name),
        price: Math.round(Number(price) * 100) / 100,
        email: email ?? null,
      })
      // Post/Redirect/Get: un refresh della pagina non reinvia il form.
      return reply.redirect(`/orders/${order.id}`, 303)
    },
  )

  app.get<{ Params: OrderParams }>(
    '/orders/:id',
    { schema: { params: orderIdSchema }, attachValidation: true },
    async (request, reply) => {
      if (request.validationError) {
        return renderError(reply, 400, 'Richiesta non valida', "L'identificativo dell'ordine non è valido.")
      }
      const order = await store.findOrder(request.params.id)
      if (!order) return renderError(reply, 404, 'Ordine non trovato', 'Non esiste un ordine con questo identificativo.')
      return reply.viewAsync('orders/detail.ejs', { title: `Ordine ${order.name}`, order })
    },
  )

  app.setNotFoundHandler((_request, reply) =>
    renderError(reply, 404, 'Pagina non trovata', 'La pagina richiesta non esiste.'),
  )

  app.setErrorHandler((error, request, reply) => {
    const rawStatus =
      typeof error === 'object' && error !== null && 'statusCode' in error
        ? Number(error.statusCode)
        : 500
    const status = rawStatus >= 400 && rawStatus < 500 ? rawStatus : 500
    if (status === 500) request.log.error(error)
    // Il dettaglio degli errori 500 non va mostrato all'utente.
    const message =
      status === 500
        ? 'Si è verificato un errore interno.'
        : error instanceof Error
          ? error.message
          : 'Richiesta non valida'
    return renderError(reply, status, 'Errore', message)
  })

  return app
}
