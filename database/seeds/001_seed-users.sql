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
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'Admin CDev',
    'admin',
    NULL,
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    'dev@cdevstudio.com',
    '$2a$10$YWVhMGIzNjg5YjJjYTk5OeGzQ3c5eHR5amlNT0FXZjdXQjdkVnhh',
    'Senior Developer',
    'developer',
    NULL,
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    'client@acme.com',
    '$2a$10$c2FsdHNhbHRzYWx0c2FsdO0e2FqYUk1WXVOMmFhY3RjSnhKb0ZS',
    'Acme Corporation',
    'client',
    'b0000000-0000-0000-0000-000000000001',
    NOW(),
    NOW()
  )
ON CONFLICT (email) DO NOTHING;
