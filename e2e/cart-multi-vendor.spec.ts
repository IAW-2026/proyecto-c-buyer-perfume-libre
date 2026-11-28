import { test, expect } from "@playwright/test";
import { getBuyerCredentials } from "./helpers/env";
import { iniciarSesionDesdeHeader } from "./helpers/auth";
import {
  limpiarCarrito,
  agregarProductoActualAlCarrito,
} from "./helpers/cart";

test.describe("Caso 2: Carrito con Productos de Distintos Vendedores (Regla de Grupo)", () => {
  test("muestra la restricción de vendedor único por orden y permite elegir grupo", async ({
    page,
  }) => {
    const { email, password } = getBuyerCredentials();

    // Precondición: Sesión iniciada y carrito limpio
    await iniciarSesionDesdeHeader(page, email, password);
    await limpiarCarrito(page);

    // 1. Agregar primer producto (Carolina Herrera Store)
    await page.goto("/producto/carolina-herrera-good-girl-3");
    await agregarProductoActualAlCarrito(page);

    // 2. Agregar segundo producto de distinto vendedor (Versace Boutique)
    await page.goto("/producto/versace-bright-crystal-5");
    await agregarProductoActualAlCarrito(page);

    // 3. Navegar a /carrito desde el header
    await page.getByRole("link", { name: /^carrito$/i }).click();
    await expect(page).toHaveURL(/\/carrito/);

    const avisoTexto =
      "Tenés productos de 2 vendedores distintos. Solo podés comprarle a un vendedor por orden. Seleccioná el grupo con el que querés continuar.";

    const verificarRestriccionMultiVendedor = async () => {
      await expect(page.getByText(avisoTexto)).toBeVisible();

      const grupoCH = page.getByRole("button", {
        name: /carolina herrera store.*1 producto/i,
      });
      const grupoVersace = page.getByRole("button", {
        name: /versace boutique.*1 producto/i,
      });

      await expect(grupoCH).toBeVisible();
      await expect(grupoVersace).toBeVisible();
      await expect(grupoCH).toHaveAttribute("aria-pressed", "false");
      await expect(grupoVersace).toHaveAttribute("aria-pressed", "false");

      await expect(
        page.getByText(/seleccioná un vendedor para ver el resumen/i),
      ).toBeVisible();
    };

    await verificarRestriccionMultiVendedor();

    // Al recargar, el carrito mantiene ambos productos y la restricción activa
    await page.reload();
    await verificarRestriccionMultiVendedor();

    // Verificar que al elegir un grupo se habilita "Continuar compra"
    await page
      .getByRole("button", { name: /carolina herrera store.*1 producto/i })
      .click();
    await expect(
      page.getByRole("link", { name: /continuar compra/i }),
    ).toBeVisible();
  });
});
