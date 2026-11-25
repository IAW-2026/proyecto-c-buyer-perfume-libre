import { defineConfig, devices } from "@playwright/test";

/**
 * Configuración oficial de Playwright para Buyer App Perfume Libre.
 * Compatible con Next.js 16 (App Router).
 */
export default defineConfig({
  testDir: "./e2e",
  // Ejecutar pruebas en paralelo en local
  fullyParallel: true,
  // Bloquear test.only en entornos de integración continua (CI)
  forbidOnly: !!process.env.CI,
  // Reintentos automáticos en CI para mitigar flaky tests por latencia de red
  retries: process.env.CI ? 2 : 0,
  // Limitar workers en CI para no saturar memoria/CPU
  workers: process.env.CI ? 1 : undefined,
  // Reporter con interfaz visual HTML y resumen en consola
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    // URL base de la aplicación
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:3000",

    // Recolectar trazas y capturas ante fallos para inspección post-mortem
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",

    // Headers o configuraciones personalizadas
    extraHTTPHeaders: {
      "x-e2e-test": "true",
    },
  },

  // Proyectos / Navegadores configurados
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
    {
      name: "Mobile Chrome",
      use: { ...devices["Pixel 5"] },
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
