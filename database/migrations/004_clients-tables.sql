-- Up Migration
-- ============================================================================
-- 004: Tabla clients.companies — Perfiles corporativos CRM
-- Consumida por: services/clients-api
-- ============================================================================

-- Tipo ENUM para estado de cliente
CREATE TYPE clients.client_status AS ENUM ('active', 'lead', 'inactive');

CREATE TABLE clients.companies (
  id                     UUID                  PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name           VARCHAR(255)          NOT NULL,
  industry               VARCHAR(150)          NOT NULL,
  tax_id                 VARCHAR(50)           NOT NULL,
  contact_person         JSONB                 NOT NULL DEFAULT '{}',
  status                 clients.client_status NOT NULL DEFAULT 'lead',
  total_projects_count   INT                   NOT NULL DEFAULT 0,
  active_projects_count  INT                   NOT NULL DEFAULT 0,
  total_spent_usd        NUMERIC(14, 2)        NOT NULL DEFAULT 0.00,
  created_at             TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ           NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_companies_tax_id UNIQUE (tax_id)
);

-- Índices de búsqueda y filtrado
CREATE INDEX idx_companies_status ON clients.companies (status);
CREATE INDEX idx_companies_name ON clients.companies (company_name);

COMMENT ON TABLE clients.companies IS 'Empresas clientes registradas en el CRM de CDev Studio.';
COMMENT ON COLUMN clients.companies.contact_person IS 'Persona de contacto principal (JSONB): { name, email, phone, role }.';
COMMENT ON COLUMN clients.companies.tax_id IS 'Identificador fiscal único de la empresa.';
COMMENT ON COLUMN clients.companies.total_spent_usd IS 'Monto total gastado acumulado en proyectos (USD).';


-- Down Migration
DROP TABLE IF EXISTS clients.companies CASCADE;
DROP TYPE IF EXISTS clients.client_status;
