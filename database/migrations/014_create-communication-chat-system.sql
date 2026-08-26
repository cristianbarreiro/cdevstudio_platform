-- ============================================================================
-- Migración 014: Sistema de Comunicación y Conversaciones por Proyecto
-- CDev Studio Platform
-- ============================================================================

-- Up Migration

-- 1. Crear esquema de comunicación
CREATE SCHEMA IF NOT EXISTS communication;

-- 2. Tabla de Conversaciones principales por Proyecto (1 proyecto = 1 conversación)
CREATE TABLE IF NOT EXISTS communication.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title VARCHAR(255) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_conversations_project UNIQUE (project_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_project_id ON communication.conversations(project_id);

-- 3. Tabla de Participantes en la Conversación
CREATE TABLE IF NOT EXISTS communication.conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES communication.conversations(id) ON DELETE CASCADE,
  participant_type VARCHAR(20) NOT NULL CHECK (participant_type IN ('admin', 'user')),
  admin_id UUID NULL REFERENCES auth.administrators(id) ON DELETE RESTRICT,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_participant_reference CHECK (
    (participant_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL) OR
    (participant_type = 'user' AND user_id IS NOT NULL AND admin_id IS NULL)
  ),
  CONSTRAINT uq_conversation_user_participant UNIQUE (conversation_id, user_id),
  CONSTRAINT uq_conversation_admin_participant UNIQUE (conversation_id, admin_id)
);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_conv ON communication.conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_user ON communication.conversation_participants(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversation_participants_admin ON communication.conversation_participants(admin_id) WHERE admin_id IS NOT NULL;

-- 4. Tabla de Mensajes Persistentes
CREATE TABLE IF NOT EXISTS communication.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES communication.conversations(id) ON DELETE CASCADE,
  sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('admin', 'user')),
  admin_id UUID NULL REFERENCES auth.administrators(id) ON DELETE SET NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  edited_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL,
  CONSTRAINT chk_message_sender CHECK (
    (sender_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL) OR
    (sender_type = 'user' AND user_id IS NOT NULL AND admin_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON communication.messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON communication.messages(conversation_id, id);

-- 5. Backfill idempotente para proyectos existentes
DO $$
DECLARE
  p RECORD;
  admin_record_id UUID;
  conv_id UUID;
  u RECORD;
BEGIN
  -- Obtener ID del admin singleton
  SELECT id INTO admin_record_id FROM auth.administrators LIMIT 1;
  IF admin_record_id IS NULL THEN
    admin_record_id := 'a0000000-0000-0000-0000-000000000001'::uuid;
  END IF;

  FOR p IN SELECT id, client_id, name FROM projects.projects LOOP
    -- Garantizar conversación
    INSERT INTO communication.conversations (project_id, title, created_at, updated_at)
    VALUES (p.id, p.name, NOW(), NOW())
    ON CONFLICT (project_id) DO UPDATE SET updated_at = NOW()
    RETURNING id INTO conv_id;

    -- Agregar Administrador Singleton automático si no existe
    IF admin_record_id IS NOT NULL THEN
      INSERT INTO communication.conversation_participants (conversation_id, participant_type, admin_id, joined_at)
      VALUES (conv_id, 'admin', admin_record_id, NOW())
      ON CONFLICT (conversation_id, admin_id) DO NOTHING;
    END IF;

    -- Agregar usuarios clientes asociados al client_id del proyecto
    FOR u IN SELECT id FROM auth.users WHERE client_id = p.client_id LOOP
      INSERT INTO communication.conversation_participants (conversation_id, participant_type, user_id, joined_at)
      VALUES (conv_id, 'user', u.id, NOW())
      ON CONFLICT (conversation_id, user_id) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- Down Migration

DROP TABLE IF EXISTS communication.messages CASCADE;
DROP TABLE IF EXISTS communication.conversation_participants CASCADE;
DROP TABLE IF EXISTS communication.conversations CASCADE;
DROP SCHEMA IF EXISTS communication CASCADE;
