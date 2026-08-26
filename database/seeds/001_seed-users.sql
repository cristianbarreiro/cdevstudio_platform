-- ============================================================================
-- Seed 001: Administrador Singleton del Sistema (auth.administrators)
-- CDev Studio Platform
-- ============================================================================
-- NOTA: El password_hash es bcrypt de 'admin123'.
-- Única cuenta administrativa global del sistema.
-- ============================================================================

INSERT INTO auth.administrators (id, is_singleton, email, password_hash, name, created_at, updated_at)
VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    true,
    'admin@cdevstudio.com',
    '$2b$10$zwfpzszPCxrWnOchjqoJy.5LaluHKB3dwOn4KARWRZ4.f4JBRGgle',
    'Admin CDev',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE 
SET email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    name = EXCLUDED.name,
    updated_at = NOW();
