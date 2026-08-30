-- Up Migration
-- 016_create-client-portal-tables.sql: Tablas para el Workspace del Portal de Clientes (Reuniones, Presupuestos, Facturas y Adjuntos de Chat)

-- 1. Tablas de Reuniones (communication.meetings)
CREATE TABLE IF NOT EXISTS communication.meetings (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID          NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  client_id         UUID          NOT NULL,
  title             VARCHAR(255)  NOT NULL,
  description       TEXT          NOT NULL DEFAULT '',
  meeting_url       TEXT          NULL,
  status            VARCHAR(20)   NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'scheduled', 'completed', 'cancelled')),
  scheduled_at      TIMESTAMPTZ   NULL,
  duration_minutes  INT           NOT NULL DEFAULT 30,
  host_name         VARCHAR(100)  NOT NULL DEFAULT 'CDev Studio Lead',
  created_by        UUID          NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meetings_client_id ON communication.meetings (client_id);
CREATE INDEX IF NOT EXISTS idx_meetings_project_id ON communication.meetings (project_id);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON communication.meetings (status);
CREATE INDEX IF NOT EXISTS idx_meetings_scheduled_at ON communication.meetings (scheduled_at);

-- 2. Tablas de Presupuestos y Propuestas Comerciales (projects.quotes)
CREATE TABLE IF NOT EXISTS projects.quotes (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID          NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  client_id         UUID          NOT NULL,
  quote_number      VARCHAR(50)   NOT NULL UNIQUE,
  title             VARCHAR(255)  NOT NULL,
  description       TEXT          NOT NULL DEFAULT '',
  amount            NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency          VARCHAR(10)   NOT NULL DEFAULT 'USD',
  status            VARCHAR(30)   NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('draft', 'pending_approval', 'approved', 'rejected', 'changes_requested')),
  valid_until       DATE          NULL,
  feedback          TEXT          NULL,
  approved_at       TIMESTAMPTZ   NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotes_client_id ON projects.quotes (client_id);
CREATE INDEX IF NOT EXISTS idx_quotes_project_id ON projects.quotes (project_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON projects.quotes (status);

-- 3. Tablas de Facturación del Cliente (projects.invoices)
CREATE TABLE IF NOT EXISTS projects.invoices (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID          NULL REFERENCES projects.projects(id) ON DELETE SET NULL,
  client_id         UUID          NOT NULL,
  invoice_number    VARCHAR(50)   NOT NULL UNIQUE,
  title             VARCHAR(255)  NOT NULL,
  amount            NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency          VARCHAR(10)   NOT NULL DEFAULT 'USD',
  status            VARCHAR(20)   NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'paid', 'overdue', 'cancelled')),
  due_date          DATE          NULL,
  paid_at           TIMESTAMPTZ   NULL,
  pdf_url           TEXT          NULL,
  notes             TEXT          NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON projects.invoices (client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON projects.invoices (project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON projects.invoices (status);

-- 4. Extensión de communication.messages para soportar adjuntos ricos
ALTER TABLE communication.messages
  ADD COLUMN IF NOT EXISTS attachment_url TEXT NULL,
  ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS attachment_type VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS attachment_size VARCHAR(50) NULL;

-- 5. Backfill inicial para proyectos existentes (idempotente)
DO $$
DECLARE
  rec RECORD;
  c_id UUID;
BEGIN
  FOR rec IN SELECT id, name, client_id FROM projects.projects LOOP
    c_id := rec.client_id;
    IF c_id IS NOT NULL THEN
      -- Crear una reunión de bienvenida agendada si no existe
      IF NOT EXISTS (SELECT 1 FROM communication.meetings WHERE project_id = rec.id) THEN
        INSERT INTO communication.meetings (project_id, client_id, title, description, meeting_url, status, scheduled_at, duration_minutes, host_name)
        VALUES (
          rec.id,
          c_id,
          'Reunión de Alineación y Sprint Planning - ' || rec.name,
          'Sesión para revisar entregables, alcance y prioridades de desarrollo.',
          'https://meet.google.com/cdev-' || substr(rec.id::text, 1, 8),
          'scheduled',
          NOW() + INTERVAL '2 days' + INTERVAL '3 hours',
          45,
          'Cristian Barreiro (Tech Lead)'
        );
      END IF;

      -- Crear presupuesto demo si no existe
      IF NOT EXISTS (SELECT 1 FROM projects.quotes WHERE project_id = rec.id) THEN
        INSERT INTO projects.quotes (project_id, client_id, quote_number, title, description, amount, currency, status, valid_until)
        VALUES (
          rec.id,
          c_id,
          'PROP-' || substr(rec.id::text, 1, 6),
          'Propuesta Técnica y Alcance Fase 1: ' || rec.name,
          'Implementación de módulos centrales, arquitectura en la nube y puesta en marcha de entornos.',
          8500.00,
          'USD',
          'approved',
          CURRENT_DATE + INTERVAL '30 days'
        );
      END IF;

      -- Crear factura inicial si no existe
      IF NOT EXISTS (SELECT 1 FROM projects.invoices WHERE project_id = rec.id) THEN
        INSERT INTO projects.invoices (project_id, client_id, invoice_number, title, amount, currency, status, due_date, paid_at, pdf_url)
        VALUES (
          rec.id,
          c_id,
          'INV-2026-' || substr(rec.id::text, 1, 4),
          'Hito 1: Setup de Arquitectura y Base de Datos - ' || rec.name,
          4250.00,
          'USD',
          'paid',
          CURRENT_DATE - INTERVAL '5 days',
          NOW() - INTERVAL '5 days',
          'https://invoices.cdevstudio.com/pdf/INV-2026-001.pdf'
        );
      END IF;
    END IF;
  END LOOP;
END $$;

-- Down Migration
/*
DROP TABLE IF EXISTS projects.invoices;
DROP TABLE IF EXISTS projects.quotes;
DROP TABLE IF EXISTS communication.meetings;

ALTER TABLE communication.messages
  DROP COLUMN IF EXISTS attachment_url,
  DROP COLUMN IF EXISTS attachment_name,
  DROP COLUMN IF EXISTS attachment_type,
  DROP COLUMN IF EXISTS attachment_size;
*/
