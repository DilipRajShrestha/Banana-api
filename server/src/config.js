import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: rootEnvPath });
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'doraemon-dev-jwt-secret-22nd-century',
  hmacSecret: process.env.HMAC_SECRET || 'doraemon-dev-hmac-secret-4d-pocket',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../data/doraemon_banana.sqlite'),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  bananaApiUrl: process.env.BANANA_API_URL || 'https://marcconrad.com/uob/banana/api.php?out=json',
  bananaApiTimeoutMs: Number(process.env.BANANA_API_TIMEOUT_MS || 4500),
  forceSvgFallback: process.env.FORCE_SVG_FALLBACK === 'true',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@doraemon.future',
  adminPassword: process.env.ADMIN_PASSWORD || 'Doraemon22nd!'
};
