const developmentToken = 'dev-secret';

export const config = {
  env: process.env.APP_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DB_PATH ?? './data/app.db',
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',
  adminToken: process.env.ADMIN_TOKEN ?? developmentToken,
  version: process.env.APP_VERSION ?? 'dev',
};

export function assertRuntimeConfig() {
  if (config.env === 'production' &&
      (!config.adminToken.trim() || config.adminToken.trim() === developmentToken)) {
    throw new Error('ADMIN_TOKEN must be set to a non-default value in production');
  }
}
