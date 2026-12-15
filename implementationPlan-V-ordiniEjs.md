# Implementation plan: ordini con EJS (Gruppo A)

## Analisi

Stato trovato in `fastify-02-esercizio`:

- scaffold fastify-cli in JavaScript, nessuna rotta degli ordini;
- `@fastify/mysql` registrato due volte, la seconda con `DB_CONNECTION_STRING` che non esiste nello schema env;
- `.env` con prefisso `DB_*` e commento "MySQL", ma il server e` Azure SQL (porta 1433);
- `ejs ^7.0.2` in `package.json`: da verificare;
- nessun `todo.md`, nessun `.agent/rules`, README generico.

Riferimento della lezione (`fastify-01-pomeriggio/avvio`):

- TypeScript eseguito da Node >= 24 (type stripping), libreria `mssql`, variabili `SQL_*`;
- pattern "store" (`OrderReader`, store in memoria e store SQL) passato a `buildApp`;
- pool aperto all'avvio e chiuso con hook `onClose`;
- schema `dbo.Orders` con `Id` e `Status`.

Scelta: allineare il progetto alla lezione, quindi si sostituisce lo scaffold JavaScript.

## Decisioni

1. Stack: TypeScript + `mssql` + store, come alla lezione. Rimossi `@fastify/mysql`, `@fastify/env`, `@fastify/autoload`, `fastify-cli`, `@fastify/sensible`.
2. Variabili d'ambiente: `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`, `SQL_TRUST_SERVER_CERTIFICATE`. I valori del `.env` attuale restano, cambiano solo i nomi.
3. Migrazione `schema.sql`: crea `dbo.Orders` come alla lezione e aggiunge in modo idempotente `Name`, `Price`, `Email`. Eseguita da `npm run db:migrate`.
4. Rotte HTML:
   - `GET /` redirect a `/orders`
   - `GET /orders` elenco
   - `GET /orders/new` form
   - `POST /orders` creazione
   - `GET /orders/:id` dettaglio (400 se UUID malformato, 404 se assente)
   - `GET /health`
5. POST (domanda assegnata al gruppo): `@fastify/formbody`, `preValidation` per normalizzare i campi, JSON Schema con `attachValidation`, rendering del form con 400 e dati reinseriti, `INSERT` parametrizzato, redirect 303 (Post/Redirect/Get).
6. Test con `node:test` e `app.inject()` su store in memoria.
7. Documenti: `README.md` completo, `todo.md`, `studenti.txt`, `presentazione.pdf` con la risposta alla domanda in evidenza, ZIP di consegna.

## Passi

1. Verificare le versioni dei pacchetti (`ejs`, `@fastify/view`, `@fastify/formbody`).
2. Creare progetto TypeScript e `package.json`.
3. `src/orders.ts`, `src/memory-orders.ts`, `src/sql-orders.ts`, `src/db.ts`, `src/migrate.ts`, `src/check-db.ts`.
4. `src/order-schema.ts` (params e body) e `src/app.ts` con le rotte.
5. Viste EJS: layout, elenco, dettaglio, form, errore.
6. Test e typecheck.
7. `.env` / `.env.example` con nomi `SQL_*`.
8. README, todo, presentazione, ZIP.
9. Rimuovere i file dello scaffold non piu` usati.
10. Rinominare questo file in `implementationPlan-V-ordiniEjs.md`.

## Limiti noti

- Il test contro Azure SQL va fatto da voi: dal mio ambiente il server non e` raggiungibile.
- Nessuna protezione CSRF (da dichiarare nella presentazione).
