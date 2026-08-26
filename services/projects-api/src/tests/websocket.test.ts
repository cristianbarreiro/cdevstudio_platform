import assert from 'node:assert/strict';
import http from 'http';
import express from 'express';
import { WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { WebSocketService } from '../services/websocket.service.js';
import { ProjectsService } from '../services/projects.service.js';
import { UserPayload } from '../middlewares/auth.js';
import { query } from '../../../../database/connection.js';

async function runWsTests() {
  console.log('🧪 Iniciando prueba de WebSocket en tiempo real...');

  const app = express();
  const server = http.createServer(app);
  WebSocketService.init(server);

  const TEST_PORT = 4199;
  await new Promise<void>((resolve) => server.listen(TEST_PORT, resolve));

  const adminPayload: UserPayload = {
    id: 'a0000000-0000-0000-0000-000000000001',
    email: 'admin@cdevstudio.com',
    role: 'admin',
  };

  const clientPayload: UserPayload = {
    id: '9f76590d-1645-4e37-be25-662112aaa30d',
    email: 'cristian@binary.com',
    role: 'client',
    clientId: 'b0000000-0000-0000-0000-000000000001',
  };

  const unauthorizedPayload: UserPayload = {
    id: '00000000-0000-0000-0000-000000000099',
    email: 'intruder@other.com',
    role: 'client',
    clientId: 'b0000000-0000-0000-0000-000000000099',
  };

  const adminToken = jwt.sign(adminPayload, config.jwtSecret, { expiresIn: '1h' });
  const clientToken = jwt.sign(clientPayload, config.jwtSecret, { expiresIn: '1h' });
  const unauthorizedToken = jwt.sign(unauthorizedPayload, config.jwtSecret, { expiresIn: '1h' });

  // Crear proyecto de prueba para la conversación
  const project = await ProjectsService.createProject(
    {
      name: 'WS Test Project ' + Date.now(),
      description: 'WS Test',
      budgetUsd: 20000,
      startDate: new Date().toISOString(),
      estimatedEndDate: new Date(Date.now() + 86400000 * 10).toISOString(),
    },
    clientPayload
  );

  const conversation = await ProjectsService.getOrCreateProjectConversation(project.id, clientPayload);

  // 1. Conectar Admin por WebSocket
  const adminWs = new WebSocket(`ws://localhost:${TEST_PORT}/ws?token=${adminToken}`);
  await new Promise<void>((resolve, reject) => {
    adminWs.on('open', resolve);
    adminWs.on('error', reject);
  });

  // 2. Conectar Cliente por WebSocket
  const clientWs = new WebSocket(`ws://localhost:${TEST_PORT}/ws?token=${clientToken}`);
  await new Promise<void>((resolve, reject) => {
    clientWs.on('open', resolve);
    clientWs.on('error', reject);
  });

  // Unir ambos a la sala de conversación
  adminWs.send(JSON.stringify({ type: 'join_conversation', conversationId: conversation.id }));
  clientWs.send(JSON.stringify({ type: 'join_conversation', conversationId: conversation.id }));

  await new Promise((r) => setTimeout(r, 200));

  // 3. Cliente envía mensaje por WS -> Admin debe recibirlo en tiempo real
  const adminReceivedPromise = new Promise<any>((resolve) => {
    adminWs.on('message', (raw) => {
      const parsed = JSON.parse(raw.toString());
      if (parsed.type === 'new_message') {
        resolve(parsed);
      }
    });
  });

  clientWs.send(
    JSON.stringify({
      type: 'send_message',
      conversationId: conversation.id,
      content: 'Mensaje en tiempo real vía WebSocket!',
    })
  );

  const receivedEvent = await adminReceivedPromise;
  assert.equal(receivedEvent.type, 'new_message');
  assert.equal(receivedEvent.conversationId, conversation.id);
  assert.equal(receivedEvent.message.content, 'Mensaje en tiempo real vía WebSocket!');
  console.log('✅ Mensaje en tiempo real recibido por Admin exitosamente.');

  // 4. Verificar persistencia en PostgreSQL
  const dbMessages = await ProjectsService.getConversationMessages(conversation.id, adminPayload);
  assert.ok(dbMessages.messages.some((m) => m.content === 'Mensaje en tiempo real vía WebSocket!'));
  console.log('✅ Mensaje persistido en PostgreSQL.');

  // 5. Usuario no autorizado intenta unirse -> Debe recibir error
  const unauthWs = new WebSocket(`ws://localhost:${TEST_PORT}/ws?token=${unauthorizedToken}`);
  await new Promise<void>((resolve) => unauthWs.on('open', resolve));

  const unauthErrorPromise = new Promise<any>((resolve) => {
    unauthWs.on('message', (raw) => {
      const parsed = JSON.parse(raw.toString());
      if (parsed.type === 'error') {
        resolve(parsed);
      }
    });
  });

  unauthWs.send(JSON.stringify({ type: 'join_conversation', conversationId: conversation.id }));
  const unauthEvent = await unauthErrorPromise;
  assert.match(unauthEvent.message, /autorización/i);
  console.log('✅ Intento de unión no autorizado rechazado exitosamente.');

  // Cleanup
  adminWs.close();
  clientWs.close();
  unauthWs.close();
  server.close();
  await ProjectsService.deleteProject(project.id, adminPayload);

  console.log('🎉 PRUEBAS DE WEBSOCKET FINALIZADAS CON ÉXITO!');
  process.exit(0);
}

runWsTests().catch((err) => {
  console.error('❌ Error en prueba WS:', err);
  process.exit(1);
});
