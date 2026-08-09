-- Up Migration
-- ============================================================================
-- 005: Tabla projects.projects — Proyectos de desarrollo
-- Consumida por: services/projects-api
-- ============================================================================

-- Tipo ENUM para estado de proyecto
CREATE TYPE projects.project_status AS ENUM ('draft', 'in_progress', 'review', 'completed', 'archived');

CREATE TABLE projects.projects (
  id                    UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id             UUID                    NOT NULL,   -- FK lógica a clients.companies.id (cross-schema)
  name                  VARCHAR(255)            NOT NULL,
  description           TEXT                    NOT NULL DEFAULT '',
  status                projects.project_status NOT NULL DEFAULT 'draft',
  progress_percentage   INT                     NOT NULL DEFAULT 0,
  budget_usd            NUMERIC(14, 2)          NOT NULL DEFAULT 0.00,
  start_date            DATE                    NULL,
  estimated_end_date    DATE                    NULL,
  created_at            TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_progress_range CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  CONSTRAINT chk_budget_positive CHECK (budget_usd >= 0),
  CONSTRAINT chk_dates_order CHECK (estimated_end_date IS NULL OR start_date IS NULL OR estimated_end_date >= start_date)
);

-- Índices de búsqueda frecuente
CREATE INDEX idx_projects_client_id ON projects.projects (client_id);
CREATE INDEX idx_projects_status ON projects.projects (status);
CREATE INDEX idx_projects_client_status ON projects.projects (client_id, status);

COMMENT ON TABLE projects.projects IS 'Proyectos de desarrollo con estados, presupuesto y seguimiento de progreso.';
COMMENT ON COLUMN projects.projects.client_id IS 'Referencia lógica a clients.companies.id. Cross-schema por diseño.';
COMMENT ON COLUMN projects.projects.progress_percentage IS 'Porcentaje de avance (0-100). Validado con CHECK constraint.';


-- Down Migration
DROP TABLE IF EXISTS projects.projects CASCADE;
DROP TYPE IF EXISTS projects.project_status;
