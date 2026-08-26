-- ============================================================================
-- Migración 013: Tabla de Administrador Singleton (auth.administrators)
-- CDev Studio Platform
-- ============================================================================

-- Up Migration

-- 1. Crear tabla auth.administrators con constraint singleton estricto
CREATE TABLE IF NOT EXISTS auth.administrators (
  id UUID PRIMARY KEY DEFAULT 'a0000000-0000-0000-0000-000000000001'::uuid,
  is_singleton BOOLEAN NOT NULL DEFAULT true,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL DEFAULT 'Admin CDev',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_singleton UNIQUE (is_singleton),
  CONSTRAINT chk_admin_singleton CHECK (is_singleton = true)
);

CREATE INDEX IF NOT EXISTS idx_administrators_email ON auth.administrators(LOWER(email));

-- 2. Migrar admin existente desde auth.users si existe
INSERT INTO auth.administrators (id, email, password_hash, name, created_at, updated_at)
SELECT id, email, password_hash, name, created_at, updated_at
FROM auth.users
WHERE role = 'admin' OR LOWER(email) = 'admin@cdevstudio.com'
LIMIT 1
ON CONFLICT (id) DO UPDATE 
SET email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    name = EXCLUDED.name,
    updated_at = NOW();

-- 3. Eliminar administrador de auth.users (auth.users queda exclusivo para client y developer)
DELETE FROM auth.users WHERE role = 'admin' OR LOWER(email) = 'admin@cdevstudio.com';

-- Down Migration

INSERT INTO auth.users (id, email, password_hash, name, role, created_at, updated_at)
SELECT id, email, password_hash, name, 'admin', created_at, updated_at
FROM auth.administrators
ON CONFLICT (id) DO NOTHING;

DROP TABLE IF EXISTS auth.administrators CASCADE;
