-- Up Migration
-- ============================================================================
-- 008: Tabla projects.project_notes — Notas de avance de proyecto
-- Consumida por: services/projects-api
-- ============================================================================

CREATE TABLE projects.project_notes (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  author      VARCHAR(255)  NOT NULL,
  content     TEXT          NOT NULL,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Índice para JOINs frecuentes con projects
CREATE INDEX idx_project_notes_project_id ON projects.project_notes (project_id);

-- Índice para ordenamiento cronológico de notas
CREATE INDEX idx_project_notes_created_at ON projects.project_notes (project_id, created_at DESC);

COMMENT ON TABLE projects.project_notes IS 'Notas de avance registradas por desarrolladores y administradores en un proyecto.';
COMMENT ON COLUMN projects.project_notes.author IS 'Nombre del autor de la nota (actualmente texto libre, futuro: FK a auth.users).';


-- Down Migration
DROP TABLE IF EXISTS projects.project_notes CASCADE;
