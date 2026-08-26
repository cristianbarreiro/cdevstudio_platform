-- Up Migration
-- ============================================================================
-- 011: Tabla projects.chat_messages — Mensajes de comunicación en el portal cliente
-- Consumida por: services/projects-api, apps/client-dashboard
-- ============================================================================

CREATE TABLE projects.chat_messages (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id     UUID          NOT NULL,
  user_id       UUID          NULL,
  sender_name   VARCHAR(255)  NOT NULL,
  sender_role   VARCHAR(100)  NOT NULL DEFAULT 'Client',
  sender_avatar TEXT          NULL,
  message_text  TEXT          NOT NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_client_id ON projects.chat_messages (client_id);
CREATE INDEX idx_chat_messages_created_at ON projects.chat_messages (client_id, created_at ASC);

COMMENT ON TABLE projects.chat_messages IS 'Mensajes persistentes del canal de comunicación del portal cliente.';

-- Down Migration
DROP TABLE IF EXISTS projects.chat_messages CASCADE;
