import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { query } from '../../../../database/connection.js';
import { ProjectsService } from '../services/projects.service.js';

describe('Admin Conversations Inbox & Unread Counter Test Suite', () => {
  let clientIdA: string;
  let clientIdB: string;
  let clientUserA: { id: string; email: string; role: 'client'; clientId: string };
  let clientUserB: { id: string; email: string; role: 'client'; clientId: string };
  let adminUser: { id: string; email: string; role: 'admin'; clientId?: string };

  let projectIdA: string;
  let projectIdB: string;
  let convAId: string;
  let convBId: string;

  before(async () => {
    const timestamp = Date.now();
    // 1. Crear empresas de prueba
    const compARes = await query(
      `INSERT INTO clients.companies (company_name, industry, tax_id)
       VALUES ('Inbox Test Corp A', 'Fintech', $1)
       RETURNING id`,
      [`TAX-INBOX-A-${timestamp}`]
    );
    clientIdA = compARes.rows[0].id;

    const compBRes = await query(
      `INSERT INTO clients.companies (company_name, industry, tax_id)
       VALUES ('Inbox Test Corp B', 'Logistics', $1)
       RETURNING id`,
      [`TAX-INBOX-B-${timestamp}`]
    );
    clientIdB = compBRes.rows[0].id;

    // 2. Crear usuarios clientes
    const userARes = await query(
      `INSERT INTO auth.users (client_id, name, email, password_hash, role)
       VALUES ($1, 'Client User A', $2, 'hash', 'client')
       RETURNING id, email, role`,
      [clientIdA, `client.a.inbox.${timestamp}@test.com`]
    );
    clientUserA = {
      id: userARes.rows[0].id,
      email: userARes.rows[0].email,
      role: 'client',
      clientId: clientIdA,
    };

    const userBRes = await query(
      `INSERT INTO auth.users (client_id, name, email, password_hash, role)
       VALUES ($1, 'Client User B', $2, 'hash', 'client')
       RETURNING id, email, role`,
      [clientIdB, `client.b.inbox.${timestamp}@test.com`]
    );
    clientUserB = {
      id: userBRes.rows[0].id,
      email: userBRes.rows[0].email,
      role: 'client',
      clientId: clientIdB,
    };

    // 3. Admin singleton
    const adminRes = await query('SELECT id, email FROM auth.administrators LIMIT 1');
    adminUser = {
      id: adminRes.rows[0].id,
      email: adminRes.rows[0].email,
      role: 'admin',
    };

    // 4. Crear 2 proyectos
    const prjA = await ProjectsService.createProject(
      {
        name: 'Project Alpha (Inbox Test)',
        description: 'Testing Admin Inbox for Alpha',
        budgetUsd: 15000,
        startDate: '2026-08-01',
        estimatedEndDate: '2026-12-31',
      },
      clientUserA
    );
    projectIdA = prjA.id;

    const prjB = await ProjectsService.createProject(
      {
        name: 'Project Beta (Inbox Test)',
        description: 'Testing Admin Inbox for Beta',
        budgetUsd: 25000,
        startDate: '2026-08-01',
        estimatedEndDate: '2026-12-31',
      },
      clientUserB
    );
    projectIdB = prjB.id;

    const convA = await ProjectsService.getOrCreateProjectConversation(projectIdA, adminUser);
    convAId = convA.id;

    const convB = await ProjectsService.getOrCreateProjectConversation(projectIdB, adminUser);
    convBId = convB.id;
  });

  after(async () => {
    // Cleanup
    if (projectIdA) await query('DELETE FROM projects.projects WHERE id = $1', [projectIdA]);
    if (projectIdB) await query('DELETE FROM projects.projects WHERE id = $1', [projectIdB]);
    if (clientIdA) await query('DELETE FROM clients.companies WHERE id = $1', [clientIdA]);
    if (clientIdB) await query('DELETE FROM clients.companies WHERE id = $1', [clientIdB]);
  });

  it('1. Admin inbox lista todas las conversaciones de proyectos con metadatos reales de PostgreSQL', async () => {
    const conversations = await ProjectsService.getAdminConversations();
    assert.ok(Array.isArray(conversations));
    assert.ok(conversations.length >= 2);

    const foundA = conversations.find((c) => c.projectId === projectIdA);
    const foundB = conversations.find((c) => c.projectId === projectIdB);

    assert.ok(foundA, 'Project Alpha conversation exists in admin inbox');
    assert.ok(foundB, 'Project Beta conversation exists in admin inbox');
    assert.equal(foundA.companyName, 'Inbox Test Corp A');
    assert.equal(foundB.companyName, 'Inbox Test Corp B');
  });

  it('2. Cliente envía mensaje -> unreadCount para el administrador se incrementa', async () => {
    // Admin marks as read initially
    await ProjectsService.markConversationAsRead(convAId, adminUser);

    // Cliente A envía 2 mensajes
    await ProjectsService.createMessage(convAId, 'Hola equipo, tengo una consulta sobre Alpha', clientUserA);
    await ProjectsService.createMessage(convAId, '¿Pudieron revisar los requerimientos?', clientUserA);

    const conversations = await ProjectsService.getAdminConversations();
    const foundA = conversations.find((c) => c.id === convAId);

    assert.ok(foundA);
    assert.equal(foundA.unreadCount, 2, 'Unread count must be exactly 2 for conversation A');
    assert.equal(foundA.lastMessage.content, '¿Pudieron revisar los requerimientos?');
    assert.equal(foundA.lastMessage.senderType, 'user');
    assert.equal(foundA.lastMessage.senderName, 'Client User A');
  });

  it('3. Admin marca la conversación como leída -> unreadCount se resetea a 0 y persiste en BD', async () => {
    await ProjectsService.markConversationAsRead(convAId, adminUser);

    const conversations = await ProjectsService.getAdminConversations();
    const foundA = conversations.find((c) => c.id === convAId);

    assert.ok(foundA);
    assert.equal(foundA.unreadCount, 0, 'Unread count must be 0 after admin reads the conversation');
  });

  it('4. Mensajes del propio admin NO incrementan el unreadCount del admin', async () => {
    await ProjectsService.createMessage(convAId, 'Hola Client User A, estamos trabajando en ello.', adminUser);

    const conversations = await ProjectsService.getAdminConversations();
    const foundA = conversations.find((c) => c.id === convAId);

    assert.ok(foundA);
    assert.equal(foundA.unreadCount, 0, 'Admin own messages should not increase admin unread counter');
    assert.equal(foundA.lastMessage.senderType, 'admin');
  });

  it('5. Historiales entre Project Alpha y Project Beta están estrictamente aislados', async () => {
    await ProjectsService.createMessage(convBId, 'Mensaje exclusivo para el Proyecto Beta', clientUserB);

    const msgsA = await ProjectsService.getConversationMessages(convAId, adminUser);
    const msgsB = await ProjectsService.getConversationMessages(convBId, adminUser);

    assert.ok(msgsA.messages.every((m) => m.content !== 'Mensaje exclusivo para el Proyecto Beta'));
    assert.ok(msgsB.messages.some((m) => m.content === 'Mensaje exclusivo para el Proyecto Beta'));
  });
});
