import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { authRouter } from './routes/auth.routes.js';
import { AuthService } from './services/auth.service.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Healthcheck
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'auth-api', timestamp: new Date().toISOString() });
});

// Rutas de API v1
app.use('/api/v1/auth', authRouter);

app.listen(config.port, async () => {
  console.log(`🚀 Auth API corriendo exitosamente en el puerto ${config.port} [${config.nodeEnv}]`);
  await AuthService.initAdminAccount();
});
