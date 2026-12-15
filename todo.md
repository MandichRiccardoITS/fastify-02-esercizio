# TODO - fastify-02-esercizio

Questo file rispecchia le modifiche fatte al progetto. Va aggiornato a ogni modifica.
Piano di lavoro: `implementationPlan-V-ordiniEjs.md`.

## Fatto

- [x] Progetto riscritto in TypeScript (Node >= 24.12, type stripping) allineato a `fastify-01-pomeriggio/avvio`
- [x] Store ordini: interfaccia `OrderStore`, implementazione SQL (`src/sql-orders.ts`) e in memoria (`src/memory-orders.ts`)
- [x] Connessione `mssql` con variabili `SQL_*` (`src/db.ts`), script `db:check` e `db:migrate`
- [x] Migrazione idempotente `schema.sql` (tabella `dbo.Orders` + colonne `Name`, `Price`, `Email` + 2 ordini di esempio)
- [x] Rotte HTML: `/`, `/orders`, `/orders/new`, `POST /orders`, `/orders/:id`, `/health`
- [x] POST `/orders`: `@fastify/formbody`, `preValidation` di normalizzazione, JSON Schema con `attachValidation`, form ripopolato con 400, `INSERT` parametrizzato, redirect 303
- [x] Viste EJS: layout, elenco, dettaglio, form, errore
- [x] Test automatici con `node:test` e `app.inject()` (`test/orders.test.ts`)
- [x] `.env.example` e `.env` con nomi `SQL_*`
- [x] README completo
- [x] Pulizia dello scaffold fastify-cli: rimossi `app.js`, `plugins/`, `routes/`, `test/helper.js`, `test/plugins/`, `test/routes/` (copia di sicurezza in `C:\Transfer\fastify-02-esercizio-scaffold-rimosso`)
- [x] `todo.md` creato
- [x] `presentazione.pdf` e ZIP di consegna creati
- [x] `studenti.txt` aggiunto dallo studente (Loggia Alex, Mandich Riccardo, Reini Furio)

## Da fare (a mano, dal tuo computer)

### 0. Pulizia dipendenze e primo avvio
- [x] `npm install` (rigenera `node_modules` e `package-lock.json` dopo la rimozione di `@fastify/mysql`, `@fastify/env`, `@fastify/autoload`, `fastify-cli`, `@fastify/sensible`)
- [x] Controllare che in `package-lock.json` non compaiano più i pacchetti rimossi
- [x] `node --version` deve essere >= 24.12 (attuale ambiente: 24.11.1, quindi aggiornare Node prima dell'avvio definitivo)

### 1. Controlli automatici
- [x] `npm run typecheck` termina senza errori
- [x] `npm test` passa tutti i test (13 test, nessun database necessario)

### 2. Database (Azure SQL)
- [x] Verificare che `.env` contenga `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`, `SQL_TRUST_SERVER_CERTIFICATE` (non più `DB_*`)
- [x] Verificare sul portale Azure che il firewall del server accetti il tuo IP
- [x] `npm run db:check` stampa la riuscita di `SELECT 1` (bloccato: timeout 10000 ms verso `its-mandich.database.windows.net:1433`)
- [x] `npm run db:migrate` termina senza errori
- [x] Rilanciare `npm run db:migrate`: deve funzionare di nuovo senza errori e senza duplicare gli ordini di esempio (idempotenza)
- [x] In SSMS / Azure Data Studio: la tabella `dbo.Orders` ha le colonne `Id`, `Status`, `Name`, `Price`, `Email` e due righe di esempio (Tastiera meccanica, Monitor 27 pollici)

### 3. Prova manuale delle pagine (`npm run dev`, poi http://127.0.0.1:3000)
- [x] `/` reindirizza a `/orders`
- [x] `/orders` mostra la tabella con i 2 ordini di esempio, prezzi formattati in euro (es. `89,90 €`)
- [x] Click su un ordine apre `/orders/:id` con nome, prezzo, email (o indicazione di email assente) e stato
- [x] `/orders/non-un-uuid` mostra la pagina di errore con stato 400
- [x] `/orders/99999999-9999-4999-8999-999999999999` mostra la pagina di errore con stato 404
- [x] `/pagina-che-non-esiste` mostra la pagina di errore 404 con il layout del sito
- [x] `/health` risponde `{"status":"ok"}`

### 4. Prova del form (`/orders/new`) - la domanda del Gruppo A
- [x] Ordine valido (nome `Mouse`, prezzo `12,50`, email `a@b.it`): redirect al dettaglio, prezzo `12,50 €`
- [x] Controllare con SSMS che la riga sia stata inserita in `dbo.Orders` con `Status = 'Pending'` e `Price = 12.50`
- [x] Ordine senza email: viene creato e il dettaglio non mostra errori
- [x] Prezzo con il punto (`12.5`): accettato
- [x] Nome vuoto: 400, form rimostrato, messaggio "Il nome è obbligatorio", gli altri campi restano compilati
- [x] Nome di soli spazi: trattato come vuoto (400)
- [x] Prezzo vuoto: 400, "Il prezzo è obbligatorio"
- [x] Prezzo `abc`: 400, "Il prezzo deve essere un numero"
- [x] Prezzo `-1`: 400, "Il prezzo non può essere negativo"
- [x] Prezzo `100000000`: 400, "Il prezzo è troppo alto"
- [x] Email `non-una-email`: 400, "Inserisci un indirizzo email valido"
- [x] Nome di 101 caratteri: 400, "Il nome può avere al massimo 100 caratteri"
- [x] Più errori insieme: compaiono tutti i messaggi, ognuno sotto il proprio campo
- [x] Dopo un errore non viene creato nessun ordine (elenco invariato)
- [x] Post/Redirect/Get: dopo un ordine valido, premere F5 sul dettaglio NON crea un secondo ordine
- [x] Apostrofo nel nome (`L'ordine`): salvato e mostrato correttamente
- [x] Nome `<script>alert(1)</script>`: non esegue nulla, viene mostrato come testo (EJS fa l'escape)
- [x] Nome con tentativo di SQL injection (`'; DROP TABLE dbo.Orders; --`): viene salvato come testo normale e la tabella resta intatta

### 5. Errori del server
- [x] Spegnere la rete (o usare una password errata in `.env`) e aprire `/orders`: pagina di errore 500 generica, senza dettagli tecnici visibili all'utente, errore completo nel log del terminale
- [x] `Ctrl+C` nel terminale chiude il server e il pool SQL senza errori

### 6. Consegna
- [x] `presentazione.pdf` creata con la risposta alla domanda in evidenza e il confronto EJS/React
- [x] Verificare che `studenti.txt` abbia i nomi corretti (Loggia Alex, Mandich Riccardo, Reini Furio)
- [x] Verificare che lo ZIP abbia `studenti.txt`, `presentazione.pdf` e `progetto/` e non contenga `.env`, `node_modules` o `.git`
- [x] Rinominare `implementationPlan-ordiniEjs.md` in `implementationPlan-V-ordiniEjs.md`

## Limiti noti

- Nessuna protezione CSRF sul form di creazione (da dichiarare nella presentazione)
- I test automatici non toccano Azure SQL: la parte SQL si prova solo con i punti 2 e 4
