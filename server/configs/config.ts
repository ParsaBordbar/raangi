import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function findServerRoot(start: string): string {
  let current = start;
  while (true) {
    if (existsSync(join(current, 'package.json'))) return current;
    const parent = dirname(current);
    if (parent === current) return start;
    current = parent;
  }
}

const serverRoot = findServerRoot(dirname(fileURLToPath(import.meta.url)));
const envFile = join(serverRoot, '.env');

if (existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // Ignore an unreadable .env file and fall back to the process environment.
  }
}

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT ?? 8787);
const oauthBaseUrl = process.env.OAUTH_BASE_URL || `http://localhost:${port}`;
const corsOrigins = (
  process.env.CORS_ORIGINS || 'http://localhost:5173,https://raangi.ir,https://www.raangi.ir'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const oauthCookieBase = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/api/auth',
};

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  isProd,
  host: process.env.HOST || '127.0.0.1',
  port,
  jsonLimit: '32kb',
  databasePath: process.env.DATABASE_PATH || resolve(serverRoot, '../data/raangidb'),
  paths: {
    serverRoot,
    dataDir: join(serverRoot, 'data'),
    logsDir: join(serverRoot, 'logs'),
    clientDist: resolve(serverRoot, '../client/dist'),
  },
  cookie: {
    name: 'session',
    base: {
      httpOnly: true,
      secure: isProd,
      // Cross-site in production: the client on raangi.ir authenticates
      // against api.raangi.ir, which needs SameSite=None; Secure rides along.
      sameSite: isProd ? ('none' as const) : ('lax' as const),
      path: '/',
    },
    maxAge: 30 * 86400000,
  },
  cors: {
    origins: corsOrigins,
  },
  rateLimit: {
    windowMs: 60_000,
    maxWrites: 40,
  },
  limits: {
    colorsPerUser: 100,
    palettesPerUser: 100,
    tagsPerItem: 5,
    paletteColorsMin: 3,
    paletteColorsMax: 6,
    defaultPageSize: 24,
    maxPageSize: 100,
  },
  oauth: {
    baseUrl: oauthBaseUrl,
    clientUrl: process.env.CLIENT_URL || (isProd ? '' : 'http://localhost:5173'),
    stateCookie: 'oauth_state',
    nextCookie: 'oauth_next',
    cookieBase: oauthCookieBase,
    stateTtlMs: 10 * 60 * 1000,
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callbackUrl:
        process.env.GOOGLE_CALLBACK_URL || oauthBaseUrl + '/api/auth/google/callback',
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
      callbackUrl:
        process.env.GITHUB_CALLBACK_URL || oauthBaseUrl + '/api/auth/github/callback',
    },
  },
} as const;
