-- ============================================================================
-- CDev Studio — Snapshot del Esquema Completo
-- ============================================================================
-- Generado a partir de: database/migrations/001..008
-- Última actualización: 2026-08-09
--
-- Este archivo es un SNAPSHOT de referencia del esquema actual de la BD.
-- NO se usa para aplicar cambios. Para eso están las migraciones.
-- Su propósito es servir como referencia rápida para desarrolladores e IAs.
-- ============================================================================

-- ── Extensiones ──────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Esquemas ─────────────────────────────────────────────────────────────────

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS projects;
CREATE SCHEMA IF NOT EXISTS clients;
CREATE SCHEMA IF NOT EXISTS communication;

-- ── Tipos ENUM ───────────────────────────────────────────────────────────────

CREATE TYPE auth.user_role AS ENUM ('admin', 'client', 'developer');
CREATE TYPE clients.client_status AS ENUM ('active', 'lead', 'inactive');
CREATE TYPE projects.project_status AS ENUM ('draft', 'in_progress', 'review', 'completed', 'archived');

-- ── ESQUEMA: auth ────────────────────────────────────────────────────────────

CREATE TABLE auth.administrators (
  id             UUID          PRIMARY KEY DEFAULT 'a0000000-0000-0000-0000-000000000001'::uuid,
  is_singleton   BOOLEAN       NOT NULL DEFAULT true,
  email          VARCHAR(255)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255)  NOT NULL,
  name           VARCHAR(255)  NOT NULL DEFAULT 'Admin CDev',
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_singleton UNIQUE (is_singleton),
  CONSTRAINT chk_admin_singleton CHECK (is_singleton = true)
);

CREATE INDEX idx_administrators_email ON auth.administrators (LOWER(email));

CREATE TABLE auth.users (
  id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email          VARCHAR(255)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  name           VARCHAR(255)  NOT NULL,
  role           auth.user_role NOT NULL DEFAULT 'client',
  client_id      UUID          NULL,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE INDEX idx_users_email ON auth.users (email);
CREATE INDEX idx_users_role ON auth.users (role);
CREATE INDEX idx_users_client_id ON auth.users (client_id) WHERE client_id IS NOT NULL;

CREATE TABLE auth.refresh_tokens (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(512)  NOT NULL,
  expires_at  TIMESTAMPTZ   NOT NULL,
  revoked_at  TIMESTAMPTZ   NULL,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id ON auth.refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON auth.refresh_tokens (token_hash);
CREATE INDEX idx_refresh_tokens_active ON auth.refresh_tokens (user_id, expires_at)
  WHERE revoked_at IS NULL;

-- ── ESQUEMA: clients ─────────────────────────────────────────────────────────

CREATE TABLE clients.companies (
  id                     UUID                  PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name           VARCHAR(255)          NOT NULL,
  industry               VARCHAR(150)          NOT NULL,
  tax_id                 VARCHAR(50)           NOT NULL,
  contact_person         JSONB                 NOT NULL DEFAULT '{}',
  status                 clients.client_status NOT NULL DEFAULT 'lead',
  total_projects_count   INT                   NOT NULL DEFAULT 0,
  active_projects_count  INT                   NOT NULL DEFAULT 0,
  total_spent_usd        NUMERIC(14, 2)        NOT NULL DEFAULT 0.00,
  created_at             TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_companies_tax_id UNIQUE (tax_id)
);

CREATE INDEX idx_companies_status ON clients.companies (status);
CREATE INDEX idx_companies_name ON clients.companies (company_name);

-- ── ESQUEMA: projects ────────────────────────────────────────────────────────

CREATE TABLE projects.projects (
  id                    UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id             UUID                    NOT NULL,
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

CREATE INDEX idx_projects_client_id ON projects.projects (client_id);
CREATE INDEX idx_projects_status ON projects.projects (status);
CREATE INDEX idx_projects_client_status ON projects.projects (client_id, status);

CREATE TABLE projects.milestones (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title       VARCHAR(255)  NOT NULL,
  due_date    DATE          NULL,
  completed   BOOLEAN       NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_milestones_project_id ON projects.milestones (project_id);

CREATE TABLE projects.deliverables (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT          NOT NULL DEFAULT '',
  file_url      TEXT          NULL,
  submitted_at  TIMESTAMPTZ   NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deliverables_project_id ON projects.deliverables (project_id);

CREATE TABLE projects.project_notes (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  author      VARCHAR(255)  NOT NULL,
  content     TEXT          NOT NULL,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_notes_project_id ON projects.project_notes (project_id);
CREATE INDEX idx_project_notes_created_at ON projects.project_notes (project_id, created_at DESC);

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

-- ── ESQUEMA: communication ───────────────────────────────────────────────────

CREATE TABLE communication.conversations (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title       VARCHAR(255)  NULL,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_conversations_project UNIQUE (project_id)
);

CREATE INDEX idx_conversations_project_id ON communication.conversations (project_id);

CREATE TABLE communication.conversation_participants (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   UUID          NOT NULL REFERENCES communication.conversations(id) ON DELETE CASCADE,
  participant_type  VARCHAR(20)   NOT NULL CHECK (participant_type IN ('admin', 'user')),
  admin_id          UUID          NULL REFERENCES auth.administrators(id) ON DELETE RESTRICT,
  user_id           UUID          NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  last_read_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_participant_reference CHECK (
    (participant_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL) OR
    (participant_type = 'user' AND user_id IS NOT NULL AND admin_id IS NULL)
  ),
  CONSTRAINT uq_conversation_user_participant UNIQUE (conversation_id, user_id),
  CONSTRAINT uq_conversation_admin_participant UNIQUE (conversation_id, admin_id)
);

CREATE INDEX idx_conversation_participants_conv ON communication.conversation_participants (conversation_id);
CREATE INDEX idx_conversation_participants_user ON communication.conversation_participants (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_conversation_participants_admin ON communication.conversation_participants (admin_id) WHERE admin_id IS NOT NULL;

CREATE TABLE communication.messages (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  UUID          NOT NULL REFERENCES communication.conversations(id) ON DELETE CASCADE,
  sender_type      VARCHAR(20)   NOT NULL CHECK (sender_type IN ('admin', 'user')),
  admin_id         UUID          NULL REFERENCES auth.administrators(id) ON DELETE SET NULL,
  user_id          UUID          NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  content          TEXT          NOT NULL CHECK (length(trim(content)) > 0),
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  edited_at        TIMESTAMPTZ   NULL,
  deleted_at       TIMESTAMPTZ   NULL,
  CONSTRAINT chk_message_sender CHECK (
    (sender_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL) OR
    (sender_type = 'user' AND user_id IS NOT NULL AND admin_id IS NULL)
  )
);

CREATE INDEX idx_messages_conversation_created ON communication.messages (conversation_id, created_at ASC);
CREATE INDEX idx_messages_conversation_id ON communication.messages (conversation_id, id);

-- ── ESQUEMA: projects (PROJECT HUB EXTENSIONS - Migración 015) ────────────────

CREATE TABLE projects.requirements (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  title               VARCHAR(255)  NOT NULL,
  description         TEXT          NOT NULL DEFAULT '',
  acceptance_criteria TEXT          NOT NULL DEFAULT '',
  priority            VARCHAR(20)   NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status              VARCHAR(30)   NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'in_review', 'approved', 'in_development', 'completed', 'rejected')),
  created_by          UUID          NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_requirements_project_id ON projects.requirements (project_id);
CREATE INDEX idx_requirements_status ON projects.requirements (status);

CREATE TABLE projects.sprints (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  sprint_number       INT           NOT NULL,
  name                VARCHAR(100)  NOT NULL,
  goal                TEXT          NOT NULL DEFAULT '',
  status              VARCHAR(20)   NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'completed')),
  start_date          DATE          NULL,
  end_date            DATE          NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sprints_project_id ON projects.sprints (project_id);

CREATE TABLE projects.tasks (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  sprint_id           UUID          NULL REFERENCES projects.sprints(id) ON DELETE SET NULL,
  requirement_id      UUID          NULL REFERENCES projects.requirements(id) ON DELETE SET NULL,
  assigned_to         UUID          NULL,
  assigned_name       VARCHAR(100)  NULL,
  title               VARCHAR(255)  NOT NULL,
  description         TEXT          NOT NULL DEFAULT '',
  status              VARCHAR(20)   NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'in_review', 'done', 'blocked')),
  priority            VARCHAR(20)   NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  estimated_hours     NUMERIC(5,2)  NULL DEFAULT 0,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_project_id ON projects.tasks (project_id);
CREATE INDEX idx_tasks_sprint_id ON projects.tasks (sprint_id);
CREATE INDEX idx_tasks_status ON projects.tasks (status);

CREATE TABLE projects.project_files (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  uploader_id         UUID          NULL,
  uploader_name       VARCHAR(100)  NOT NULL DEFAULT 'CDev Studio',
  name                VARCHAR(255)  NOT NULL,
  file_url            TEXT          NOT NULL,
  file_size           VARCHAR(50)   NOT NULL DEFAULT '1.0 MB',
  file_type           VARCHAR(50)   NOT NULL DEFAULT 'document',
  is_internal         BOOLEAN       NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_files_project_id ON projects.project_files (project_id);
CREATE INDEX idx_project_files_internal ON projects.project_files (project_id, is_internal);

CREATE TABLE projects.project_deployments (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  environment         VARCHAR(30)   NOT NULL CHECK (environment IN ('development', 'staging', 'production', 'demo')),
  status              VARCHAR(30)   NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deploying', 'inactive', 'maintenance')),
  url                 TEXT          NOT NULL,
  version             VARCHAR(50)   NOT NULL DEFAULT 'v1.0.0',
  last_deployed_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deployments_project_id ON projects.project_deployments (project_id);

CREATE TABLE projects.project_activities (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID          NOT NULL REFERENCES projects.projects(id) ON DELETE CASCADE,
  actor_id            UUID          NULL,
  actor_name          VARCHAR(100)  NOT NULL,
  actor_role          VARCHAR(50)   NOT NULL,
  action_type         VARCHAR(50)   NOT NULL,
  description         TEXT          NOT NULL,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activities_project_id ON projects.project_activities (project_id, created_at DESC);

