import { defineConfig, devices } from '@playwright/test'

// Entorno aislado: puertos distintos de los de desarrollo (3001 y 5173), para
// no tocar los servidores abiertos ni sus datos. El backend usa la base de
// `DATABASE_URL_TEST` (`backend/test/setup-env.ts` la impone y rechaza que sea
// la de desarrollo) y necesita `db-test` levantado y migrado.
const FRONTEND_PORT = 5174
const API_PORT = 3002
const baseURL = `http://localhost:${FRONTEND_PORT}`
const apiURL = `http://localhost:${API_PORT}`
// Ollama FALSO de las pruebas de sugerencias (HU-04): ni el 11434 (el Ollama del
// equipo) ni el 11435 (el de Compose). Nada habla con un modelo real.
const FAKE_OLLAMA_PORT = 11436

// Compila el backend en `node_modules/.cache/`, sin borrar `backend/dist`, que
// puede estar en uso por `npm run start:dev`.
const BACKEND_OUT = 'node_modules/.cache/nivelia-e2e'
const backendCommand = [
  `rm -rf ${BACKEND_OUT}`,
  `npx tsc -p tsconfig.build.json --outDir ${BACKEND_OUT} --incremental false`,
  `node -r ts-node/register -r ./test/setup-env.ts ${BACKEND_OUT}/main.js`,
].join(' && ')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node tests/support/fake-ollama.mjs',
      url: `http://127.0.0.1:${FAKE_OLLAMA_PORT}/__health`,
      env: { FAKE_OLLAMA_PORT: String(FAKE_OLLAMA_PORT) },
      reuseExistingServer: false,
      timeout: 15_000,
    },
    {
      command: backendCommand,
      cwd: '../backend',
      // `/formations` consulta la base: sin `db-test` o sin la tabla responde
      // con error y Playwright no lo da por disponible.
      url: `${apiURL}/formations`,
      env: {
        PORT: String(API_PORT),
        FRONTEND_ORIGIN: baseURL,
        // El backend real, con su adaptador real, apuntado al Ollama falso. El
        // límite se sube para que las pruebas no lo agoten (el límite real lo
        // prueba Jest).
        AI_BASE_URL: `http://127.0.0.1:${FAKE_OLLAMA_PORT}`,
        AI_TIMEOUT_MS: '20000',
        AI_RATE_LIMIT_MAX: '1000',
      },
      // Siempre arranca sus propios servidores: si un puerto está ocupado, la
      // prueba falla en lugar de ejecutarse contra otra aplicación.
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: `npm run dev -- --port ${FRONTEND_PORT}`,
      url: baseURL,
      env: { VITE_API_URL: apiURL, VITE_API_TIMEOUT_MS: '15000' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
