export const orderIdSchema = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', format: 'uuid' },
  },
}

// Ajv di Fastify converte i tipi (coerceTypes): "12.5" diventa il numero 12.5.
export const newOrderSchema = {
  type: 'object',
  required: ['name', 'price'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    price: { type: 'number', minimum: 0, maximum: 99999999.99 },
    email: { type: 'string', format: 'email', maxLength: 254 },
  },
}

export type OrderField = 'name' | 'price' | 'email'
export type OrderFormValues = Record<OrderField, string>
export type FieldErrors = Partial<Record<OrderField | 'form', string>>

const fields: OrderField[] = ['name', 'price', 'email']

function isField(value: string): value is OrderField {
  return (fields as string[]).includes(value)
}

// Normalizza il body del form prima della validazione:
// toglie gli spazi, accetta la virgola decimale e tratta i campi vuoti come assenti
// (così "price" vuoto fallisce come "required" e "email" vuota è semplicemente omessa).
export function normalizeOrderBody(body: unknown): void {
  if (typeof body !== 'object' || body === null) return
  const data = body as Record<string, unknown>
  for (const field of fields) {
    const value = data[field]
    if (typeof value !== 'string') continue
    let text = value.trim()
    if (field === 'price') text = text.replace(',', '.')
    if (text === '') delete data[field]
    else data[field] = text
  }
}

// Valori da rimettere nel form dopo un errore, così l'utente non riscrive tutto.
export function toFormValues(body: unknown): OrderFormValues {
  const data = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  return {
    name: String(data.name ?? ''),
    price: String(data.price ?? ''),
    email: String(data.email ?? ''),
  }
}

type ValidationIssue = {
  keyword: string
  instancePath: string
  params: Record<string, unknown>
}

function messageFor(field: OrderField, keyword: string): string {
  switch (field) {
    case 'name':
      return keyword === 'maxLength'
        ? 'Il nome può avere al massimo 100 caratteri'
        : 'Il nome è obbligatorio'
    case 'price':
      if (keyword === 'required') return 'Il prezzo è obbligatorio'
      if (keyword === 'minimum') return 'Il prezzo non può essere negativo'
      if (keyword === 'maximum') return 'Il prezzo è troppo alto'
      return 'Il prezzo deve essere un numero (es. 12,50)'
    case 'email':
      return keyword === 'maxLength'
        ? "L'email può avere al massimo 254 caratteri"
        : 'Inserisci un indirizzo email valido'
  }
}

export function toFieldErrors(error: { validation?: ValidationIssue[] } | undefined): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error?.validation ?? []) {
    const field =
      issue.keyword === 'required' ? String(issue.params.missingProperty) : issue.instancePath.slice(1)
    if (isField(field)) errors[field] ??= messageFor(field, issue.keyword)
    else errors.form ??= 'I dati inviati non sono validi'
  }
  return errors
}

export function validateOrderFields(body: unknown): FieldErrors {
  const data = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const errors: FieldErrors = {}

  const name = typeof data.name === 'string' ? data.name.trim() : ''
  if (!name) errors.name = 'Il nome è obbligatorio'
  else if (name.length > 100) errors.name = 'Il nome può avere al massimo 100 caratteri'

  if (data.price === undefined || data.price === null || String(data.price).trim() === '') {
    errors.price = 'Il prezzo è obbligatorio'
  } else {
    const price = Number(String(data.price).replace(',', '.'))
    if (!Number.isFinite(price)) errors.price = 'Il prezzo deve essere un numero'
    else if (price < 0) errors.price = 'Il prezzo non può essere negativo'
    else if (price > 99999999.99) errors.price = 'Il prezzo è troppo alto'
  }

  const email = typeof data.email === 'string' ? data.email.trim() : ''
  if (email) {
    if (email.length > 254) errors.email = "L'email può avere al massimo 254 caratteri"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Inserisci un indirizzo email valido'
    }
  }

  return errors
}
