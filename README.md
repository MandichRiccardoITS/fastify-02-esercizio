# fastify-02-esercizio

Gestione ordini con **Fastify**, pagine HTML generate dal server con **EJS** e database **Azure SQL** (libreria `mssql`). È l'esercizio del Gruppo A: elenco, dettaglio e creazione di ordini tramite form HTML.

Il progetto segue lo stesso stile di `fastify-01-pomeriggio/avvio` (lezione): TypeScript eseguito direttamente da Node, pattern "store" per l'accesso ai dati, pool SQL aperto all'avvio e chiuso con l'app.

## Requisiti

- Node.js **>= 24.12** (esegue i file `.ts` senza compilare)
- Un database Azure SQL raggiungibile (o SQL Server locale)

## Avvio rapido

```bash
npm install
cp .env.example .env      # su Windows: copy .env.example .env, poi compila i valori
npm run db:check          # verifica la connessione al database
npm run db:migrate        # crea/aggiorna la tabella dbo.Orders (si può rilanciare)
npm run dev               # http://127.0.0.1:3000 (riavvio automatico)
```

## Variabili d'ambiente (`.env`)

| Variabile | Significato |
|---|---|
| `SQL_SERVER` | host del server, es. `nome.database.windows.net` |
| `SQL_PORT` | porta TCP (default `1433`) |
| `SQL_DATABASE` | nome del database |
| `SQL_USER` / `SQL_PASSWORD` | credenziali |
| `SQL_TRUST_SERVER_CERTIFICATE` | `true` solo per un database locale con certificato autofirmato |

`.env` è escluso da git; `.env.example` è il modello da copiare.

## Script npm

| Comando | Cosa fa |
|---|---|
| `npm run dev` | avvia il server con riavvio automatico |
| `npm start` | avvia il server |
| `npm test` | esegue i test (`node:test`, store in memoria, nessun database) |
| `npm run typecheck` | controllo dei tipi TypeScript |
| `npm run db:check` | esegue `SELECT 1` sul database |
| `npm run db:migrate` | applica `schema.sql` |

## Rotte

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/` | redirect a `/orders` |
| GET | `/orders` | elenco ordini |
| GET | `/orders/new` | form di creazione |
| POST | `/orders` | crea l'ordine (400 col form ripopolato se i dati non sono validi, 303 verso il dettaglio se ok) |
| GET | `/orders/:id` | dettaglio (400 se l'id non è un UUID, 404 se non esiste) |
| GET | `/health` | `{ "status": "ok" }` |

## Struttura

```
src/
  server.ts        avvio: apre il pool SQL, crea l'app, gestisce lo spegnimento
  app.ts           buildApp(store): plugin, rotte e gestione errori
  orders.ts        tipi Order, NewOrder e interfaccia OrderStore
  order-schema.ts  JSON Schema, normalizzazione del form e messaggi di errore
  sql-orders.ts    OrderStore su Azure SQL (query parametrizzate)
  memory-orders.ts OrderStore in memoria, usato dai test
  db.ts            connessione al database
  check-db.ts      script npm run db:check
  migrate.ts       script npm run db:migrate (esegue schema.sql a batch)
views/             template EJS (layout, elenco, dettaglio, form, errore)
test/              test con app.inject()
schema.sql         migrazione idempotente di dbo.Orders
```

## Come funziona la creazione di un ordine (POST /orders)

1. `@fastify/formbody` legge il body `application/x-www-form-urlencoded` del form.
2. L'hook `preValidation` normalizza i campi: toglie gli spazi, accetta la virgola decimale (`12,50`) e considera assenti i campi vuoti.
3. Lo schema JSON (`newOrderSchema`) valida `name`, `price` ed `email`; con `attachValidation: true` un errore non produce una risposta automatica ma arriva al handler in `request.validationError`.
4. Se non valido: risposta **400** con lo stesso form, i valori già inseriti e un messaggio sotto ogni campo errato.
5. Se valido: `INSERT` parametrizzato (nessuna concatenazione di stringhe nella query) e redirect **303** al dettaglio (pattern Post/Redirect/Get: ricaricare la pagina non reinvia il form).

## Confronto tra rendering EJS e React + API REST

- **EJS / server-side rendering:** Fastify produce direttamente l'HTML. Il vantaggio è una soluzione semplice, con meno configurazione, navigazione progressivamente più comprensibile e rendering funzionante senza un secondo applicativo frontend. Lo svantaggio è che ogni interazione può richiedere una richiesta completa e il server contiene anche la logica di presentazione.
- **React + API REST:** React gestisce l'interfaccia nel browser e Fastify espone endpoint JSON. Il vantaggio è una UI interattiva, componenti riutilizzabili e separazione tra frontend/backend. Gli svantaggi sono maggiore complessità, gestione dello stato, build/deploy separato o coordinato e necessità di definire e documentare attentamente le API.
- Nel laboratorio EJS è stata scelta per mantenere form, validazione e rendering nello stesso flusso Fastify. React sarebbe preferibile per una UI ricca e fortemente dinamica; EJS è appropriato per pagine CRUD semplici, SEO e contenuti generati dal server.

## Convenzioni per chi sviluppa

- Lo store è iniettato: `buildApp(store)`. In produzione è `createSqlStore(pool)`, nei test `createMemoryStore()`. Una nuova funzione di accesso ai dati va aggiunta a `OrderStore` e implementata in **entrambi** gli store.
- Le viste ricevono sempre tutte le variabili che usano (EJS dà errore se una variabile manca).
- Per cambiare lo schema del database aggiungi un passo idempotente in `schema.sql` (batch separati da `GO`).
- Aggiorna `todo.md` a ogni modifica.

## Limiti noti

- Nessuna protezione CSRF sul form di creazione.
- I test non toccano Azure SQL: la query reale (`sql-orders.ts`) va provata a mano con `npm run db:migrate` e `npm run dev`.
- Il piano di lavoro è in `implementationPlan-V-ordiniEjs.md`.
