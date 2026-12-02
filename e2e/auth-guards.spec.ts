import { test, expect } from "@playwright/test";
import { getBuyerCredentials } from "./helpers/env";
import { iniciarSesionDesdeHeader } from "./helpers/auth";

test.describe("Caso 3: Control de Acceso a Zonas Prohibidas (Seguridad / RBAC)", () => {
  test.describe("Escenario A — Usuario no autenticado", () => {
    const rutasProtegidas = [
      "/admin",
      "/checkout",
      "/compras",
      "/carrito",
      "/favoritos",
    ];

    for (const ruta of rutasProtegidas) {
      test(`redirige al portal de Clerk al navegar sin sesión a ${ruta}`, async ({
        page,
      }) => {
        await page.goto(ruta);

        // Redirige al portal alojado de Clerk
        await expect(page).toHaveURL(/accounts\.dev\/sign-in/, {
          timeout: 15_000,
        });

        await expect(
          page.getByRole("heading", { name: /sign in to perfume libre/i }),
        ).toBeVisible({ timeout: 15_000 });

        await expect(
          page
            .getByLabel(/email address/i)
            .or(page.getByPlaceholder(/enter your email address/i)),
        ).toBeVisible();

        await expect(
          page.getByRole("button", { name: /^continue$/i }),
        ).toBeVisible();
      });
    }
  });

  test.describe("Escenario B — Usuario autenticado con rol USER (no admin)", () => {
    test("redirige a / y no muestra contenido administrativo al intentar acceder a /admin", async ({
      page,
    }) => {
      const { email, password } = getBuyerCredentials();

      await iniciarSesionDesdeHeader(page, email, password);

      await page.goto("/admin");

      // Debe redirigir a la home / y no renderizar panel administrativo
      await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
      await expect(
        page.getByRole("heading", { name: /catálogo de fragancias/i }),
      ).toBeAttached();
    });
  });
});
