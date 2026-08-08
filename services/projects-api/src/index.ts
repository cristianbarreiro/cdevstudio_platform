import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { projectsRouter } from './routes/projects.routes.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Healthcheck
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'projects-api', timestamp: new Date().toISOString() });
});

// Rutas de API v1
app.use('/api/v1/projects', projectsRouter);

app.listen(config.port, () => {
  console.log(`🚀 Projects API corriendo exitosamente en el puerto ${config.port} [${config.nodeEnv}]`);
});
