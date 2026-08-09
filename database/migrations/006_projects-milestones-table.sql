-- Up Migration
-- ============================================================================
-- 006: Tabla projects.milestones — Hitos de proyecto
-- Consumida por: services/projects-api
-- ============================================================================

CREATE TABLE projects.milestones (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title       VARCHAR(255)  NOT NULL,
  due_date    DATE          NULL,
  completed   BOOLEAN       NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Índice para JOINs frecuentes con projects
CREATE INDEX idx_milestones_project_id ON projects.milestones (project_id);

COMMENT ON TABLE projects.milestones IS 'Hitos (milestones) asociados a un proyecto con fecha límite y estado de completitud.';


-- Down Migration
DROP TABLE IF EXISTS projects.milestones CASCADE;
