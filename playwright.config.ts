import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";

// Cargar variables de entorno exclusivas para pruebas E2E
dotenv.config({ path: path.resolve(__dirname, ".env.test") });

/**
 * Configuración oficial de Playwright para Buyer App Perfume Libre.
 * Compatible con Next.js 16 (App Router) — Solo navegadores Desktop.
 */
export default defineConfig({
  testDir: "./e2e",
  // Ejecutar en serie (1 worker) para evitar condiciones de carrera sobre el mismo usuario/carrito en BD
  fullyParallel: false,
  // Bloquear test.only en entornos de integración continua (CI)
  forbidOnly: !!process.env.CI,
  // Reintentos automáticos en CI para mitigar flaky tests por latencia de red
  retries: process.env.CI ? 2 : 0,
  // 1 worker para garantizar aislamiento del estado de carrito y órdenes del usuario de prueba
  workers: 1,
  // Reporter con interfaz visual HTML y resumen en consola
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    // URL base de la aplicación
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:3000",

    // Recolectar trazas y capturas ante fallos para inspección post-mortem
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  // Proyectos / Navegadores configurados (solo Desktop)
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  // Iniciar automáticamente el servidor Next.js antes de ejecutar las pruebas
  webServer: {
    command: process.env.CI ? "npm run build && npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
