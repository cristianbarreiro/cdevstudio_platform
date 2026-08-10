-- ============================================================================
-- Seed 001: Usuarios del sistema (auth.users)
-- Fuente: services/auth-api/src/services/auth.service.ts (líneas 7-36)
-- ============================================================================
-- NOTA: Los password_hash son bcrypt de 'admin123', 'dev123', 'client123'.
-- Generados con bcrypt.hashSync(password, 10) — válidos para login en desarrollo.
-- ============================================================================

INSERT INTO auth.users (id, email, password_hash, name, role, client_id, created_at, updated_at)
VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    'admin@cdevstudio.com',
    '$2b$10$zwfpzszPCxrWnOchjqoJy.5LaluHKB3dwOn4KARWRZ4.f4JBRGgle',
    'Admin CDev',
    'admin',
    NULL,
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    'dev@cdevstudio.com',
    '$2b$10$XFYMU325psEXHjAX2DFF1Oc.FWMs06PeYsp30cHXvGrL1VGqrq2d6',
    'Senior Developer',
    'developer',
    NULL,
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    'client@acme.com',
    '$2b$10$kXUVIpEV.fXSxi7dqtZS6u3QRc/.rpQVnWe88JtZJf8JuEG350tEW',
    'Acme Corporation',
    'client',
    'b0000000-0000-0000-0000-000000000001',
    NOW(),
    NOW()
  )
ON CONFLICT (email) DO NOTHING;
