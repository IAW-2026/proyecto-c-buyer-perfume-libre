import { test, expect } from "@playwright/test";
import { getBuyerCredentials } from "./helpers/env";
import {
  iniciarSesionDesdeHeader,
  cerrarSesion,
  getUserButtonLocator,
} from "./helpers/auth";

test.describe("Caso 4: Flujo de Login y Logout", () => {
  test("inicia sesión desde el modal de Clerk, cierra sesión y bloquea rutas protegidas tras logout", async ({
    page,
  }) => {
    const { email, password } = getBuyerCredentials();

    // 1 a 4. Iniciar sesión desde el header y verificar avatar de usuario
    await iniciarSesionDesdeHeader(page, email, password);
    await expect(page).toHaveURL(/\/$/);
    await expect(getUserButtonLocator(page)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^ingresar$/i }),
    ).toBeHidden();

    // 5. Cerrar sesión desde <UserButton /> -> "Sign out"
    await cerrarSesion(page);
    await expect(
      page.getByRole("button", { name: /^ingresar$/i }),
    ).toBeVisible();

    // Resultado esperado: al intentar navegar a /checkout o /admin redirige a sign-in
    await page.goto("/checkout");
    await expect(page).toHaveURL(/accounts\.dev\/sign-in/, {
      timeout: 15_000,
    });

    await page.goto("/admin");
    await expect(page).toHaveURL(/accounts\.dev\/sign-in/, {
      timeout: 15_000,
    });
  });
});
