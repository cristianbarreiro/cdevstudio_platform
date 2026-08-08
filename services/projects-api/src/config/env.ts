import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4002', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'cdev_studio_jwt_super_secret_key_2026',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
