import assert from 'node:assert/strict';
import { query } from '../../../../database/connection.js';
import { ProjectsService } from '../services/projects.service.js';
import { UserPayload } from '../middlewares/auth.js';

async function runTests() {
  console.log('🧪 Iniciando batería de pruebas para el Sistema de Conversaciones y Chat...');

  // 1. Identidades de prueba
  const adminUser: UserPayload = {
    id: 'a0000000-0000-0000-0000-000000000001',
    email: 'admin@cdevstudio.com',
    role: 'admin',
  };

  const clientUserA: UserPayload = {
    id: '9f76590d-1645-4e37-be25-662112aaa30d',
    email: 'cristian@binary.com',
    role: 'client',
    clientId: 'b0000000-0000-0000-0000-000000000001',
  };

  const clientUserB: UserPayload = {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'other@client.com',
    role: 'client',
    clientId: 'b0000000-0000-0000-0000-000000000002',
  };

  // Crear empresa B y usuario B si no existen
  await query(
    `INSERT INTO clients.companies (id, company_name, industry, tax_id, status)
     VALUES ('b0000000-0000-0000-0000-000000000002', 'Empresa B Corp', 'Technology', 'TAX-B-123', 'active')
     ON CONFLICT (id) DO NOTHING`
  );
  await query(
    `INSERT INTO auth.users (id, email, password_hash, name, role, client_id)
     VALUES ('00000000-0000-0000-0000-000000000002', 'other@client.com', 'dummy_hash', 'Usuario B', 'client', 'b0000000-0000-0000-0000-000000000002')
     ON CONFLICT (id) DO NOTHING`
  );

  // 2. Test: Crear proyecto crea automáticamente conversación + admin + cliente creador
  console.log('➡️ Test 1: Crear proyecto garantiza conversación y participantes iniciales...');
  const newProj = await ProjectsService.createProject(
    {
      name: 'Proyecto Test Chat ' + Date.now(),
      description: 'Test de chat persistente',
      budgetUsd: 15000,
      startDate: new Date().toISOString(),
      estimatedEndDate: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
    clientUserA
  );

  const conv = await ProjectsService.getOrCreateProjectConversation(newProj.id, clientUserA);
  assert.ok(conv.id, 'La conversación debe tener un ID válido');
  assert.equal(conv.projectId, newProj.id, 'El project_id debe coincidir');

  const participants = await ProjectsService.getConversationParticipants(conv.id, clientUserA);
  assert.ok(participants.some((p) => p.participantType === 'admin'), 'El Administrador debe ser participante automático');
  assert.ok(participants.some((p) => p.userId === clientUserA.id), 'El usuario cliente debe ser participante');
  console.log('✅ Test 1 aprobado.');

  // 3. Test: Multi-tenant boundary - Cliente B no puede acceder a la conversación de Proyecto A
  console.log('➡️ Test 2: Control Multi-Tenant (Cliente ajeno no puede acceder a conversación)...');
  try {
    await ProjectsService.getOrCreateProjectConversation(newProj.id, clientUserB);
    assert.fail('Cliente B no debería poder acceder');
  } catch (err: any) {
    assert.match(err.message, /autorización/i);
  }

  try {
    await ProjectsService.getConversationMessages(conv.id, clientUserB);
    assert.fail('Cliente B no debería poder leer mensajes');
  } catch (err: any) {
    assert.match(err.message, /autorización/i);
  }
  console.log('✅ Test 2 aprobado.');

  // 4. Test: Admin puede acceder a cualquier conversación
  console.log('➡️ Test 3: Administrador Global tiene acceso garantizado a la conversación...');
  const adminViewConv = await ProjectsService.getOrCreateProjectConversation(newProj.id, adminUser);
  assert.equal(adminViewConv.id, conv.id);
  console.log('✅ Test 3 aprobado.');

  // 5. Test: Persistencia de mensajes en PostgreSQL y derivación de identidad real
  console.log('➡️ Test 4: Persistencia y derivación de identidad de mensajes...');
  const clientMsg = await ProjectsService.createMessage(conv.id, 'Hola equipo de CDev Studio!', clientUserA);
  assert.equal(clientMsg.content, 'Hola equipo de CDev Studio!');
  assert.equal(clientMsg.senderType, 'user');
  assert.ok(clientMsg.senderName, 'Debe incluir nombre real del remitente');
  assert.ok(clientMsg.senderInitials, 'Debe incluir iniciales reales');

  const adminMsg = await ProjectsService.createMessage(conv.id, 'Hola Cristian, estamos listos con el sprint.', adminUser);
  assert.equal(adminMsg.content, 'Hola Cristian, estamos listos con el sprint.');
  assert.equal(adminMsg.senderType, 'admin');
  assert.equal(adminMsg.senderRole, 'admin');

  const { messages } = await ProjectsService.getConversationMessages(conv.id, clientUserA);
  assert.equal(messages.length, 2);
  assert.equal(messages[0].id, clientMsg.id);
  assert.equal(messages[1].id, adminMsg.id);
  console.log('✅ Test 4 aprobado.');

  // 6. Test: Intento de remover al administrador global es estrictamente bloqueado
  console.log('➡️ Test 5: Administrador es participante obligatorio y no puede ser removido...');
  const adminParticipant = participants.find((p) => p.participantType === 'admin');
  assert.ok(adminParticipant, 'Debe existir participante admin');

  try {
    await ProjectsService.removeConversationParticipant(conv.id, adminParticipant!.id, adminUser);
    assert.fail('El admin no debe poder ser eliminado');
  } catch (err: any) {
    assert.match(err.message, /obligatorio/i);
  }
  console.log('✅ Test 5 aprobado.');

  // 7. Test: Restricción de unicidad estructural (1 proyecto = 1 conversación)
  console.log('➡️ Test 6: Restricción estructural UNIQUE(project_id) en PostgreSQL...');
  const rawInsertDupe = await query(
    `INSERT INTO communication.conversations (project_id, title)
     VALUES ($1, 'Conversación Duplicada')
     ON CONFLICT (project_id) DO NOTHING
     RETURNING id`,
    [newProj.id]
  );
  assert.equal(rawInsertDupe.rows.length, 0, 'No debe permitir insertar una segunda conversación para el mismo proyecto');
  console.log('✅ Test 6 aprobado.');

  // Limpieza de datos de prueba
  await ProjectsService.deleteProject(newProj.id, adminUser);
  await query('DELETE FROM auth.users WHERE id = $1', ['00000000-0000-0000-0000-000000000002']);
  await query('DELETE FROM clients.companies WHERE id = $1', ['b0000000-0000-0000-0000-000000000002']);

  console.log('🎉 TODAS LAS PRUEBAS DEL SISTEMA DE CHAT PASARON EXITOSAMENTE!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('❌ Error en pruebas:', err);
  process.exit(1);
});
