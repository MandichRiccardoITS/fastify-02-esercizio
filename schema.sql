-- Migrazione idempotente di dbo.Orders. Eseguibile più volte: usa `npm run db:migrate`.
-- Le righe "GO" separano i batch (come in SSMS): una colonna appena aggiunta
-- con ALTER TABLE si può usare solo nel batch successivo.

-- 1. Tabella della lezione
IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders
    (
        Id uniqueidentifier NOT NULL PRIMARY KEY,
        Status varchar(7) NOT NULL CHECK (Status IN ('Pending', 'Ready'))
    );
END;
GO

-- 2. Modifica: colonne necessarie al form di creazione.
--    I DEFAULT permettono di aggiungere colonne NOT NULL anche se la tabella contiene già righe.
IF COL_LENGTH(N'dbo.Orders', N'Name') IS NULL
    ALTER TABLE dbo.Orders ADD Name nvarchar(100) NOT NULL
        CONSTRAINT DF_Orders_Name DEFAULT N'(senza nome)';
GO

IF COL_LENGTH(N'dbo.Orders', N'Price') IS NULL
    ALTER TABLE dbo.Orders ADD Price decimal(10, 2) NOT NULL
        CONSTRAINT DF_Orders_Price DEFAULT 0
        CONSTRAINT CK_Orders_Price CHECK (Price >= 0);
GO

IF COL_LENGTH(N'dbo.Orders', N'Email') IS NULL
    ALTER TABLE dbo.Orders ADD Email nvarchar(254) NULL;
GO

-- 3. Dati di esempio della lezione (solo se mancano), con i nuovi campi
IF NOT EXISTS (SELECT 1 FROM dbo.Orders WHERE Id = '11111111-1111-4111-8111-111111111111')
    INSERT INTO dbo.Orders (Id, Status, Name, Price, Email)
    VALUES ('11111111-1111-4111-8111-111111111111', 'Pending', N'Tastiera meccanica', 89.90, N'mario.rossi@example.com');

IF NOT EXISTS (SELECT 1 FROM dbo.Orders WHERE Id = '22222222-2222-4222-8222-222222222222')
    INSERT INTO dbo.Orders (Id, Status, Name, Price, Email)
    VALUES ('22222222-2222-4222-8222-222222222222', 'Ready', N'Monitor 27 pollici', 219.00, NULL);
GO
