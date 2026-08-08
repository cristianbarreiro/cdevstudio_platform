import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { clientsRouter } from './routes/clients.routes.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Healthcheck
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'clients-api', timestamp: new Date().toISOString() });
});

// Rutas de API v1
app.use('/api/v1/clients', clientsRouter);

app.listen(config.port, () => {
  console.log(`🚀 Clients API corriendo exitosamente en el puerto ${config.port} [${config.nodeEnv}]`);
});
