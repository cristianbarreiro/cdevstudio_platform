-- ============================================================================
-- Seed 002: Empresas clientes (clients.companies)
-- Fuente: services/clients-api/src/services/clients.service.ts (líneas 4-41)
-- ============================================================================

INSERT INTO clients.companies (id, company_name, industry, tax_id, contact_person, status, total_projects_count, active_projects_count, total_spent_usd, created_at, updated_at)
VALUES
  (
    'b0000000-0000-0000-0000-000000000001',
    'Acme Corporation',
    'Tecnología & Servicios',
    'US-92837419-A',
    '{"name": "John Acme", "email": "client@acme.com", "phone": "+1-555-0192", "role": "VP of Technology"}'::jsonb,
    'active',
    2,
    1,
    43000.00,
    '2026-01-15T10:00:00.000Z',
    '2026-08-01T12:00:00.000Z'
  ),
  (
    'b0000000-0000-0000-0000-000000000002',
    'Nexus Global Ltd.',
    'E-Commerce',
    'UK-44129841-B',
    '{"name": "Sarah Connor", "email": "sarah@nexus.io", "phone": "+44-20-7946-0912", "role": "Head of Product"}'::jsonb,
    'active',
    1,
    1,
    28000.00,
    '2026-03-20T10:00:00.000Z',
    '2026-08-05T14:00:00.000Z'
  )
ON CONFLICT (tax_id) DO NOTHING;
