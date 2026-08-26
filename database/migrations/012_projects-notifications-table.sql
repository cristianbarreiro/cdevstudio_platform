-- Up Migration
-- ============================================================================
-- 012: Tabla projects.notifications — Notificaciones del portal cliente
-- Consumida por: services/projects-api, apps/client-dashboard
-- ============================================================================

CREATE TABLE projects.notifications (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id         UUID          NOT NULL,
  user_id           UUID          NULL,
  title             VARCHAR(255)  NOT NULL,
  description       TEXT          NOT NULL DEFAULT '',
  project_name      VARCHAR(255)  NULL,
  category          VARCHAR(50)   NOT NULL DEFAULT 'update',
  read              BOOLEAN       NOT NULL DEFAULT false,
  action_text       VARCHAR(100)  NULL,
  milestone_details JSONB         NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_client_id ON projects.notifications (client_id);
CREATE INDEX idx_notifications_client_read ON projects.notifications (client_id, read);
CREATE INDEX idx_notifications_created_at ON projects.notifications (client_id, created_at DESC);

COMMENT ON TABLE projects.notifications IS 'Notificaciones e hitos alcanzados para clientes del portal.';

-- Down Migration
DROP TABLE IF EXISTS projects.notifications CASCADE;
