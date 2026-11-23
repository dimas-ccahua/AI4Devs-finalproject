import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// Las pruebas e2e usan siempre la base de datos de prueba (DATABASE_URL_TEST),
// nunca la de desarrollo. `.env` no sobrescribe las variables ya definidas.
// No se usa `process.loadEnvFile`: escribe en el `process.env` del proceso, y
// Jest da a cada entorno de pruebas su propia copia.
const envFile = join(__dirname, '..', '.env');
if (existsSync(envFile)) {
  for (const [key, value] of Object.entries(
    parseEnv(readFileSync(envFile, 'utf8')),
  )) {
    process.env[key] ??= value;
  }
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

// Identifica la base de datos de una URL de PostgreSQL por host, puerto y
// nombre, sin credenciales ni parámetros. Los errores nunca incluyen la URL.
function databaseTarget(name: string, value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} no es una URL válida`);
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error(`${name} no es una URL de PostgreSQL`);
  }
  // `?host=` sustituye al host de la URL en el cliente `pg`.
  let host = (url.searchParams.get('host') ?? url.hostname)
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1');
  if (LOOPBACK_HOSTS.has(host)) {
    host = 'loopback';
  }
  const port = url.searchParams.get('port') ?? (url.port || '5432');
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  return `${host}:${port}/${database}`;
}

const testUrl = process.env.DATABASE_URL_TEST;
if (!testUrl) {
  throw new Error(
    'DATABASE_URL_TEST no está definida (ver backend/.env.example)',
  );
}

const devUrl = process.env.DATABASE_URL;
if (
  devUrl &&
  databaseTarget('DATABASE_URL_TEST', testUrl) ===
    databaseTarget('DATABASE_URL', devUrl)
) {
  throw new Error(
    'DATABASE_URL_TEST apunta a la misma base de datos que DATABASE_URL ' +
      '(mismo host, puerto y nombre). Las pruebas necesitan una base separada.',
  );
}

process.env.DATABASE_URL = testUrl;
