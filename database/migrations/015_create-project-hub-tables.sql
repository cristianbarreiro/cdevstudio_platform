-- ============================================================================
-- Migración 015: Tablas y extensiones para el Project Hub
-- CDev Studio Platform
-- ============================================================================

-- Up Migration

-- 1. Ampliar tabla projects.projects con trazabilidad a solicitud original y repositorio
ALTER TABLE projects.projects
  ADD COLUMN IF NOT EXISTS request_id UUID NULL REFERENCES projects.project_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS github_repo VARCHAR(255) NULL;

-- 2. Ampliar tabla projects.deliverables con estado de aprobación, versionado y feedback
ALTER TABLE projects.deliverables
  ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL DEFAULT 'submitted',
  ADD COLUMN IF NOT EXISTS version VARCHAR(50) NOT NULL DEFAULT 'v1.0',
  ADD COLUMN IF NOT EXISTS feedback TEXT NULL;

-- 3. Tabla projects.requirements — Requisitos funcionales y criterios de aceptación
CREATE TABLE IF NOT EXISTS projects.requirements (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title               VARCHAR(255)  NOT NULL,
  description         TEXT          NOT NULL DEFAULT '',
  acceptance_criteria TEXT          NOT NULL DEFAULT '',
  priority            VARCHAR(20)   NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status              VARCHAR(50)   NOT NULL DEFAULT 'approved' CHECK (status IN ('proposed', 'in_review', 'approved', 'in_development', 'completed', 'rejected')),
  created_by          UUID          NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requirements_project_id ON projects.requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_requirements_status ON projects.requirements(project_id, status);

COMMENT ON TABLE projects.requirements IS 'Requisitos formales y criterios de aceptación acordados para el proyecto.';

-- 4. Tabla projects.sprints — Sprints e iteraciones de desarrollo
CREATE TABLE IF NOT EXISTS projects.sprints (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  sprint_number       INT           NOT NULL DEFAULT 1,
  name                VARCHAR(255)  NOT NULL,
  goal                TEXT          NOT NULL DEFAULT '',
  status              VARCHAR(50)   NOT NULL DEFAULT 'active' CHECK (status IN ('planning', 'active', 'completed')),
  start_date          DATE          NULL,
  end_date            DATE          NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sprints_project_id ON projects.sprints(project_id);

COMMENT ON TABLE projects.sprints IS 'Sprints e iteraciones ágiles de trabajo asociadas a cada proyecto.';

-- 5. Tabla projects.tasks — Tareas de trabajo vinculadas a sprints y/o requisitos
CREATE TABLE IF NOT EXISTS projects.tasks (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  sprint_id           UUID          NULL REFERENCES projects.sprints(id) ON DELETE SET NULL,
  requirement_id      UUID          NULL REFERENCES projects.requirements(id) ON DELETE SET NULL,
  assigned_to         UUID          NULL,
  assigned_name       VARCHAR(255)  NULL,
  title               VARCHAR(255)  NOT NULL,
  description         TEXT          NOT NULL DEFAULT '',
  status              VARCHAR(50)   NOT NULL DEFAULT 'in_progress' CHECK (status IN ('todo', 'in_progress', 'in_review', 'done', 'blocked')),
  priority            VARCHAR(20)   NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  estimated_hours     NUMERIC(6, 2) NULL DEFAULT 0.00,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON projects.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_sprint_id ON projects.tasks(sprint_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON projects.tasks(project_id, status);

COMMENT ON TABLE projects.tasks IS 'Tareas de desarrollo técnico asociadas a sprints y requerimientos.';

-- 6. Tabla projects.project_files — Archivos y recursos compartidos
CREATE TABLE IF NOT EXISTS projects.project_files (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  uploader_id         UUID          NULL,
  uploader_name       VARCHAR(255)  NOT NULL DEFAULT 'CDEV Studio',
  name                VARCHAR(255)  NOT NULL,
  file_url            TEXT          NOT NULL,
  file_size           VARCHAR(50)   NOT NULL DEFAULT '1.2 MB',
  file_type           VARCHAR(50)   NOT NULL DEFAULT 'document' CHECK (file_type IN ('pdf', 'doc', 'design', 'archive', 'image', 'code', 'document')),
  is_internal         BOOLEAN       NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_files_project_id ON projects.project_files(project_id);
CREATE INDEX IF NOT EXISTS idx_project_files_visibility ON projects.project_files(project_id, is_internal);

COMMENT ON TABLE projects.project_files IS 'Repositorio de archivos, documentos y especificaciones de proyectos.';

-- 7. Tabla projects.project_deployments — Entornos en vivo y despliegues
CREATE TABLE IF NOT EXISTS projects.project_deployments (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  environment         VARCHAR(50)   NOT NULL CHECK (environment IN ('development', 'staging', 'production', 'demo')),
  status              VARCHAR(50)   NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deploying', 'inactive', 'maintenance')),
  url                 TEXT          NOT NULL,
  version             VARCHAR(50)   NOT NULL DEFAULT 'v1.0.0',
  last_deployed_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_deployments_project_id ON projects.project_deployments(project_id);

COMMENT ON TABLE projects.project_deployments IS 'Entornos públicos y privados de despliegue y demo de cada proyecto.';

-- 8. Tabla projects.project_activities — Timeline de auditoría y eventos
CREATE TABLE IF NOT EXISTS projects.project_activities (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  actor_id            UUID          NULL,
  actor_name          VARCHAR(255)  NOT NULL DEFAULT 'Sistema',
  actor_role          VARCHAR(50)   NOT NULL DEFAULT 'Developer',
  action_type         VARCHAR(50)   NOT NULL,
  description         TEXT          NOT NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_activities_project_created ON projects.project_activities(project_id, created_at DESC);

COMMENT ON TABLE projects.project_activities IS 'Línea de tiempo cronológica de eventos y actividades relevantes del proyecto.';

-- 9. Backfill inicial para proyectos existentes
DO $$
DECLARE
  p RECORD;
  sprint_rec_id UUID;
  req1_id UUID;
  req2_id UUID;
BEGIN
  FOR p IN SELECT id, name FROM projects.projects LOOP
    -- Actualizar repo GitHub simulado
    UPDATE projects.projects 
    SET github_repo = 'cdevstudio/' || lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g'))
    WHERE id = p.id AND github_repo IS NULL;

    -- Backfill de Requisitos
    INSERT INTO projects.requirements (project_id, title, description, acceptance_criteria, priority, status)
    VALUES 
      (p.id, 'Arquitectura Base y Autenticación Segura', 'Diseño de la infraestructura central y seguridad con RBAC y JWT.', '1. Login/Register funcional con bcrypt\n2. Middleware RBAC\n3. Sesiones persistentes', 'critical', 'completed'),
      (p.id, 'Módulo de Gestión y Seguimiento en Vivo', 'Visualización de datos en tiempo real y centro de colaboración.', '1. Métricas actualizadas\n2. Carga en < 1s\n3. Sincronización continua', 'high', 'in_development'),
      (p.id, 'Integración de Pasarela de Pagos y Facturación', 'Flujo de suscripciones y facturación electrónica.', '1. Checkout seguro\n2. Webhooks de pago\n3. Facturas automáticas', 'medium', 'approved')
    ON CONFLICT DO NOTHING;

    -- Backfill de Sprint
    IF NOT EXISTS (SELECT 1 FROM projects.sprints WHERE project_id = p.id) THEN
      INSERT INTO projects.sprints (project_id, sprint_number, name, goal, status, start_date, end_date)
      VALUES (p.id, 1, 'Sprint 1: Núcleo y Arquitectura', 'Implementación del MVP fundacional y servicios clave.', 'active', CURRENT_DATE - INTERVAL '7 days', CURRENT_DATE + INTERVAL '7 days')
      RETURNING id INTO sprint_rec_id;

      -- Backfill de Tareas para el Sprint
      INSERT INTO projects.tasks (project_id, sprint_id, title, description, status, priority, estimated_hours, assigned_name)
      VALUES
        (p.id, sprint_rec_id, 'Configuración de esquema PostgreSQL e índices', 'Creación de esquemas y constraints.', 'done', 'high', 8, 'Alex Rivera'),
        (p.id, sprint_rec_id, 'Desarrollo de endpoints REST y middleware JWT', 'Autenticación y endpoints de proyectos.', 'done', 'high', 12, 'Alex Rivera'),
        (p.id, sprint_rec_id, 'Construcción del Project Hub interactivo', 'Diseño de interfaz modular con 8 pestañas y responsive.', 'in_progress', 'critical', 16, 'Sofia Chen'),
        (p.id, sprint_rec_id, 'Implementación de pruebas unitarias y de integración', 'Cobertura de flujos de autorización y navegación.', 'todo', 'medium', 6, 'Mateo Rossi')
      ON CONFLICT DO NOTHING;
    END IF;

    -- Backfill de Archivos compartidos
    INSERT INTO projects.project_files (project_id, name, file_url, file_size, file_type, uploader_name, is_internal)
    VALUES
      (p.id, 'Especificación_Técnica_' || regexp_replace(p.name, '\s+', '_', 'g') || '.pdf', 'https://docs.cdevstudio.com/spec.pdf', '2.4 MB', 'pdf', 'CDEV Studio', false),
      (p.id, 'Design_Tokens_UI_Kit.fig', 'https://figma.com/@cdevstudio/design-system', '8.1 MB', 'design', 'Sofia Chen', false),
      (p.id, 'Contrato_Servicios_Firmado.pdf', 'https://docs.cdevstudio.com/contract.pdf', '1.1 MB', 'pdf', 'Legal CDEV', false)
    ON CONFLICT DO NOTHING;

    -- Backfill de Despliegues
    INSERT INTO projects.project_deployments (project_id, environment, status, url, version, last_deployed_at)
    VALUES
      (p.id, 'staging', 'active', 'https://staging-' || lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g')) || '.cdevstudio.app', 'v0.9.4-rc', NOW() - INTERVAL '2 hours'),
      (p.id, 'production', 'active', 'https://' || lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g')) || '.cdevstudio.com', 'v1.0.0', NOW() - INTERVAL '1 day')
    ON CONFLICT DO NOTHING;

    -- Backfill de Actividad
    INSERT INTO projects.project_activities (project_id, actor_name, actor_role, action_type, description, created_at)
    VALUES
      (p.id, 'Sistema', 'System', 'project_created', 'Proyecto inicializado y asignado en CDev Studio.', NOW() - INTERVAL '5 days'),
      (p.id, 'Alex Rivera', 'Tech Lead', 'sprint_started', 'Sprint 1: Núcleo y Arquitectura iniciado formalmente.', NOW() - INTERVAL '4 days'),
      (p.id, 'Sofia Chen', 'Frontend Engineer', 'task_completed', 'Completada la integración de autenticación y componentes base.', NOW() - INTERVAL '2 days'),
      (p.id, 'CDEV Studio', 'Orchestrator', 'deployment_updated', 'Nuevo build desplegado exitosamente en el entorno Staging (v0.9.4-rc).', NOW() - INTERVAL '2 hours')
    ON CONFLICT DO NOTHING;

  END LOOP;
END $$;

-- Down Migration

DROP TABLE IF EXISTS projects.project_activities CASCADE;
DROP TABLE IF EXISTS projects.project_deployments CASCADE;
DROP TABLE IF EXISTS projects.project_files CASCADE;
DROP TABLE IF EXISTS projects.tasks CASCADE;
DROP TABLE IF EXISTS projects.sprints CASCADE;
DROP TABLE IF EXISTS projects.requirements CASCADE;

ALTER TABLE projects.deliverables
  DROP COLUMN IF EXISTS feedback,
  DROP COLUMN IF EXISTS version,
  DROP COLUMN IF EXISTS status;

ALTER TABLE projects.projects
  DROP COLUMN IF EXISTS github_repo,
  DROP COLUMN IF EXISTS request_id;
