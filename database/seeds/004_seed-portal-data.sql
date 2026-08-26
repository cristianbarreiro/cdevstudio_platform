-- ============================================================================
-- Seed 004: Datos de portal (members, chat, notifications, requests)
-- ============================================================================

-- ── Project Members ─────────────────────────────────────────────────────────

INSERT INTO projects.project_members (id, project_id, user_id, name, role, avatar, is_online, active_tasks, created_at)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'c0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000002',
    'Senior Developer',
    'Lead Developer',
    'https://api.dicebear.com/7.x/initials/svg?seed=Senior+Dev&backgroundColor=6366f1&textColor=ffffff',
    true,
    5,
    NOW()
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'c0000000-0000-0000-0000-000000000001',
    NULL,
    'Sarah Jenkins',
    'Lead Designer',
    'https://api.dicebear.com/7.x/initials/svg?seed=Sarah+Jenkins&backgroundColor=ec4899&textColor=ffffff',
    true,
    3,
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- ── Chat Messages ───────────────────────────────────────────────────────────

INSERT INTO projects.chat_messages (id, client_id, user_id, sender_name, sender_role, sender_avatar, message_text, created_at)
VALUES
  (
    '10000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000002',
    'Senior Developer',
    'Lead Dev',
    'https://api.dicebear.com/7.x/initials/svg?seed=Senior+Dev&backgroundColor=6366f1&textColor=ffffff',
    'Hola John, hemos desplegado los últimos avances del Portal Corporativo en el entorno de staging.',
    NOW() - INTERVAL '2 hours'
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000003',
    'Acme Corporation',
    'VP of Technology',
    'https://api.dicebear.com/7.x/initials/svg?seed=Acme&backgroundColor=6366f1&textColor=ffffff',
    'Excelente trabajo. Revisaremos la integración y les daremos feedback hoy mismo.',
    NOW() - INTERVAL '1 hour'
  )
ON CONFLICT (id) DO NOTHING;

-- ── Notifications ───────────────────────────────────────────────────────────

INSERT INTO projects.notifications (id, client_id, title, description, project_name, category, read, action_text, milestone_details, created_at)
VALUES
  (
    '20000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'Hito Completado: Diseño UX/UI e Identidad',
    'Entregable de diseño aprobado y componentes iniciales validados.',
    'Portal Corporativo Acme',
    'milestone',
    false,
    'Ver Detalles del Hito',
    '{"completedItems": 3, "totalItems": 3, "badgeText": "FASE 1 COMPLETADA"}'::jsonb,
    NOW() - INTERVAL '30 minutes'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'b0000000-0000-0000-0000-000000000001',
    'Despliegue a Staging Realizado',
    'Última versión de la plataforma lista para pruebas de aceptación QA.',
    'Portal Corporativo Acme',
    'deployment',
    false,
    'Abrir Entorno Staging',
    NULL,
    NOW() - INTERVAL '2 hours'
  )
ON CONFLICT (id) DO NOTHING;
