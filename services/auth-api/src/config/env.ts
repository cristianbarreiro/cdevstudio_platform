import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'cdev_studio_jwt_super_secret_key_2026',
  refreshSecret: process.env.REFRESH_SECRET || 'cdev_studio_refresh_super_secret_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  refreshExpiresIn: process.env.REFRESH_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@cdevstudio.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
  adminName: process.env.ADMIN_NAME || 'Admin CDev',
};
