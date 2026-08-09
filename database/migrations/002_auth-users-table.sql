-- Up Migration
-- ============================================================================
-- 002: Tabla auth.users — Usuarios del sistema con roles RBAC
-- Consumida por: services/auth-api
-- ============================================================================

-- Tipo ENUM para roles de usuario
CREATE TYPE auth.user_role AS ENUM ('admin', 'client', 'developer');

CREATE TABLE auth.users (
  id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email          VARCHAR(255)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  name           VARCHAR(255)  NOT NULL,
  role           auth.user_role NOT NULL DEFAULT 'client',
  client_id      UUID          NULL,       -- FK lógica a clients.companies (cross-schema)
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_users_email UNIQUE (email)
);

-- Índices de búsqueda frecuente
CREATE INDEX idx_users_email ON auth.users (email);
CREATE INDEX idx_users_role ON auth.users (role);
CREATE INDEX idx_users_client_id ON auth.users (client_id) WHERE client_id IS NOT NULL;

COMMENT ON TABLE auth.users IS 'Usuarios autenticables del sistema con roles RBAC.';
COMMENT ON COLUMN auth.users.client_id IS 'Referencia lógica a clients.companies.id para usuarios con rol client.';
COMMENT ON COLUMN auth.users.password_hash IS 'Hash bcrypt del password. NUNCA exponer en respuestas JSON.';


-- Down Migration
DROP TABLE IF EXISTS auth.users CASCADE;
DROP TYPE IF EXISTS auth.user_role;
