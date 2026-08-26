import http from 'http';
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { projectsRouter } from './routes/projects.routes.js';
import { WebSocketService } from './services/websocket.service.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Healthcheck
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'projects-api', timestamp: new Date().toISOString() });
});

// Rutas de API v1
app.use('/api/v1/projects', projectsRouter);

// Crear servidor HTTP y vincular WebSocket Server
const server = http.createServer(app);
WebSocketService.init(server);

server.listen(config.port, () => {
  console.log(`🚀 Projects API + WebSocket corriendo exitosamente en el puerto ${config.port} [${config.nodeEnv}]`);
});
