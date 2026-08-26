-- Up Migration
-- ============================================================================
-- 010: Tabla projects.project_members — Miembros y equipo asignado a proyectos
-- Consumida por: services/projects-api, apps/client-dashboard
-- ============================================================================

CREATE TABLE projects.project_members (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  user_id       UUID          NULL,
  name          VARCHAR(255)  NOT NULL,
  role          VARCHAR(100)  NOT NULL DEFAULT 'Developer',
  avatar        TEXT          NULL,
  is_online     BOOLEAN       NOT NULL DEFAULT false,
  active_tasks  INT           NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_members_project_id ON projects.project_members (project_id);
CREATE INDEX idx_project_members_user_id ON projects.project_members (user_id) WHERE user_id IS NOT NULL;

COMMENT ON TABLE projects.project_members IS 'Asignaciones de miembros del equipo de ingeniería y diseño a proyectos específicos.';

-- Down Migration
DROP TABLE IF EXISTS projects.project_members CASCADE;
