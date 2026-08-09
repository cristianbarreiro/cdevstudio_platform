-- ============================================================================
-- Seed 003: Proyectos, Milestones, Deliverables y Notas
-- Fuente: services/projects-api/src/services/projects.service.ts (líneas 4-59)
-- ============================================================================

-- ── Proyectos ────────────────────────────────────────────────────────────────

INSERT INTO projects.projects (id, client_id, name, description, status, progress_percentage, budget_usd, start_date, estimated_end_date, created_at, updated_at)
VALUES
  (
    'c0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',  -- Acme Corporation
    'Portal Corporativo Acme',
    'Rediseño completo de la plataforma web y migración a arquitectura React 19.',
    'in_progress',
    65,
    15000.00,
    '2026-06-01',
    '2026-09-30',
    '2026-06-01T10:00:00.000Z',
    '2026-08-01T12:00:00.000Z'
  ),
  (
    'c0000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000002',  -- Nexus Global Ltd.
    'Nexus E-Commerce Platform',
    'Plataforma de comercio electrónico de alta disponibilidad.',
    'review',
    90,
    28000.00,
    '2026-04-10',
    '2026-08-25',
    '2026-04-10T10:00:00.000Z',
    '2026-08-05T16:00:00.000Z'
  )
ON CONFLICT (id) DO NOTHING;

-- ── Milestones ───────────────────────────────────────────────────────────────

INSERT INTO projects.milestones (id, project_id, title, due_date, completed)
VALUES
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Diseño UX/UI e Identidad', '2026-06-20', true),
  ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Desarrollo Front-end Portal', '2026-08-15', false),
  ('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Integración Backend & QA', '2026-09-15', false),
  ('d0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000002', 'Arquitectura de Base de Datos', '2026-05-01', true),
  ('d0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000002', 'Integración Gateway de Pagos', '2026-07-10', true)
ON CONFLICT (id) DO NOTHING;

-- ── Deliverables ─────────────────────────────────────────────────────────────

INSERT INTO projects.deliverables (id, project_id, title, description, file_url, submitted_at)
VALUES
  (
    'e0000000-0000-0000-0000-000000000001',
    'c0000000-0000-0000-0000-000000000001',
    'Figma Design System UI',
    'Componentes y tokens de diseño interactivo.',
    'https://figma.com/acme-design-system',
    '2026-06-18T10:00:00.000Z'
  )
ON CONFLICT (id) DO NOTHING;

-- ── Project Notes ────────────────────────────────────────────────────────────

INSERT INTO projects.project_notes (id, project_id, author, content, created_at)
VALUES
  (
    'f0000000-0000-0000-0000-000000000001',
    'c0000000-0000-0000-0000-000000000001',
    'Senior Developer',
    'Sprint 2 completado exitosamente con 95% de cobertura de pruebas.',
    '2026-07-28T14:30:00.000Z'
  )
ON CONFLICT (id) DO NOTHING;
