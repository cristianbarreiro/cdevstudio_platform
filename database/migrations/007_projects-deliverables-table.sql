-- Up Migration
-- ============================================================================
-- 007: Tabla projects.deliverables — Entregables de proyecto
-- Consumida por: services/projects-api
-- ============================================================================

CREATE TABLE projects.deliverables (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT          NOT NULL DEFAULT '',
  file_url      TEXT          NULL,
  submitted_at  TIMESTAMPTZ   NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Índice para JOINs frecuentes con projects
CREATE INDEX idx_deliverables_project_id ON projects.deliverables (project_id);

COMMENT ON TABLE projects.deliverables IS 'Entregables (archivos, links, assets) asociados a un proyecto.';
COMMENT ON COLUMN projects.deliverables.file_url IS 'URL del archivo entregable (almacenamiento externo, Figma, Drive, etc.).';


-- Down Migration
DROP TABLE IF EXISTS projects.deliverables CASCADE;
