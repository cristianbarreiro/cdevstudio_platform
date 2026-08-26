-- Up Migration
-- ============================================================================
-- 009: Tabla projects.project_requests — Solicitudes de proyecto de clientes
-- Consumida por: services/projects-api, apps/client-dashboard
-- ============================================================================

CREATE TABLE projects.project_requests (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id           UUID          NOT NULL,
  user_id             UUID          NULL,
  project_name        VARCHAR(255)  NOT NULL,
  challenge           TEXT          NOT NULL DEFAULT '',
  category            VARCHAR(50)   NOT NULL DEFAULT 'web',
  budget_range        INT           NOT NULL DEFAULT 50,
  estimated_timeline  VARCHAR(100)  NOT NULL DEFAULT '1-3 Months',
  client_name         VARCHAR(255)  NOT NULL,
  client_email        VARCHAR(255)  NOT NULL,
  status              VARCHAR(50)   NOT NULL DEFAULT 'pending',
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_requests_client_id ON projects.project_requests (client_id);
CREATE INDEX idx_project_requests_created_at ON projects.project_requests (created_at DESC);

COMMENT ON TABLE projects.project_requests IS 'Solicitudes de iniciativas de proyectos enviadas por clientes desde el portal.';

-- Down Migration
DROP TABLE IF EXISTS projects.project_requests CASCADE;
