import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { buildApp } from '../src/app.ts'
import { createMemoryStore } from '../src/memory-orders.ts'

const existingId = '11111111-1111-4111-8111-111111111111'

function setup(t: TestContext) {
  const app = buildApp(createMemoryStore())
  t.after(() => app.close())
  return app
}

function form(data: Record<string, string>) {
  return {
    method: 'POST',
    url: '/orders',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    payload: new URLSearchParams(data).toString(),
  } as const
}

test('GET /health risponde ok', async t => {
  const res = await setup(t).inject('/health')
  assert.equal(res.statusCode, 200)
  assert.deepEqual(res.json(), { status: 'ok' })
})

test('GET / reindirizza a /orders', async t => {
  const res = await setup(t).inject('/')
  assert.equal(res.statusCode, 302)
  assert.equal(res.headers.location, '/orders')
})

test('GET /orders mostra l\'elenco', async t => {
  const res = await setup(t).inject('/orders')
  assert.equal(res.statusCode, 200)
  assert.match(res.headers['content-type'] as string, /text\/html/)
  assert.match(res.body, /Tastiera meccanica/)
})

test('GET /orders/new mostra il form', async t => {
  const res = await setup(t).inject('/orders/new')
  assert.equal(res.statusCode, 200)
  assert.match(res.body, /<form method="post" action="\/orders"/)
})

test('GET /orders/:id mostra il dettaglio', async t => {
  const res = await setup(t).inject(`/orders/${existingId}`)
  assert.equal(res.statusCode, 200)
  assert.match(res.body, /Tastiera meccanica/)
})

test('GET /orders/:id con id malformato risponde 400', async t => {
  const res = await setup(t).inject('/orders/non-un-uuid')
  assert.equal(res.statusCode, 400)
})

test('GET /orders/:id inesistente risponde 404', async t => {
  const res = await setup(t).inject('/orders/99999999-9999-4999-8999-999999999999')
  assert.equal(res.statusCode, 404)
})

test('POST /orders valido crea l\'ordine e fa redirect 303', async t => {
  const app = setup(t)
  const res = await app.inject(form({ name: 'Mouse', price: '12,50', email: 'a@b.it' }))
  assert.equal(res.statusCode, 303)
  const location = res.headers.location as string
  assert.match(location, /^\/orders\/[0-9a-f-]{36}$/)

  const detail = await app.inject(location)
  assert.equal(detail.statusCode, 200)
  assert.match(detail.body, /Mouse/)
})

test('POST /orders accetta l\'email vuota', async t => {
  const res = await setup(t).inject(form({ name: 'Cavo', price: '5', email: '' }))
  assert.equal(res.statusCode, 303)
})

test('POST /orders non valido risponde 400 e rimostra il form con i dati', async t => {
  const res = await setup(t).inject(form({ name: '', price: 'abc', email: 'non-una-email' }))
  assert.equal(res.statusCode, 400)
  assert.match(res.body, /Il nome è obbligatorio/)
  assert.match(res.body, /Il prezzo deve essere un numero/)
  assert.match(res.body, /Inserisci un indirizzo email valido/)
  assert.match(res.body, /value="abc"/)
  assert.match(res.body, /value="non-una-email"/)
})

test('POST /orders rifiuta il prezzo negativo', async t => {
  const res = await setup(t).inject(form({ name: 'Mouse', price: '-1' }))
  assert.equal(res.statusCode, 400)
  assert.match(res.body, /Il prezzo non può essere negativo/)
})

test('POST /orders non crea nulla se i dati non sono validi', async t => {
  const app = setup(t)
  await app.inject(form({ name: '', price: '1' }))
  const list = await app.inject('/orders')
  assert.doesNotMatch(list.body, /\(senza nome\)/)
  assert.equal((list.body.match(/<tr>/g) ?? []).length, 3) // intestazione + 2 ordini iniziali
})

test('il valore inserito è escapato nell\'HTML', async t => {
  const res = await setup(t).inject(form({ name: '<script>alert(1)</script>', price: 'x' }))
  assert.equal(res.statusCode, 400)
  assert.doesNotMatch(res.body, /<script>alert/)
})
