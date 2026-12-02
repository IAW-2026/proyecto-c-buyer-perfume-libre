import { test, expect } from "@playwright/test";
import { getBuyerCredentials } from "./helpers/env";
import { iniciarSesionDesdeHeader } from "./helpers/auth";
import {
  limpiarCarrito,
  agregarProductoActualAlCarrito,
} from "./helpers/cart";

test.describe("Caso 1: Navegación de Catálogo y Agregar al Carrito (Con Sesión)", () => {
  test("busca un perfume en el catálogo, lo agrega al carrito y persiste tras recargar", async ({
    page,
  }) => {
    const { email, password } = getBuyerCredentials();

    // Precondición: Sesión iniciada y carrito limpio
    await iniciarSesionDesdeHeader(page, email, password);
    await limpiarCarrito(page);

    // 1. Entrar al catálogo en /
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /catálogo de fragancias/i }),
    ).toBeAttached();

    // 2. Buscar "Carolina Herrera Good Girl" en el buscador principal
    const buscador = page.getByPlaceholder("Buscar marcas, notas olfativas...");
    await expect(buscador).toBeVisible();
    await buscador.fill("Carolina Herrera Good Girl");
    await buscador.press("Enter");

    await expect(page).toHaveURL(/\/\?page=1&q=Carolina/i);

    // 3. Hacer clic en la tarjeta del producto
    const tarjetaProducto = page
      .getByRole("link", { name: /carolina herrera good girl/i })
      .first();
    await expect(tarjetaProducto).toBeVisible();
    await tarjetaProducto.click();

    // 4. Verificar ruta de detalle, heading y precio formateado ($ 145.000)
    await expect(page).toHaveURL(/\/producto\/carolina-herrera-good-girl-3/);
    await expect(
      page.getByRole("heading", { name: /carolina herrera good girl/i }),
    ).toBeVisible();
    await expect(page.getByText(/\$\s*145\.000/).first()).toBeVisible();

    // 5. Agregar al carrito desde el detalle
    await agregarProductoActualAlCarrito(page);

    // 6. Ir a /carrito haciendo clic en el link del header
    await page.getByRole("link", { name: /^carrito$/i }).click();
    await expect(page).toHaveURL(/\/carrito/);

    // Resultado esperado en /carrito
    const verificarEstadoCarrito = async () => {
      await expect(
        page.getByRole("heading", { name: /^tu carrito$/i }),
      ).toBeVisible();

      await expect(
        page.getByRole("button", {
          name: /carolina herrera store.*1 producto/i,
        }),
      ).toBeVisible();

      await expect(
        page.getByRole("link", { name: /carolina herrera good girl/i }),
      ).toBeVisible();

      // Verificar cantidad inicial 1 entre los botones de cantidad
      await expect(
        page.getByRole("button", { name: /disminuir cantidad/i }),
      ).toBeDisabled();

      await expect(
        page.getByRole("heading", { name: /resumen de compra/i }),
      ).toBeVisible();
      await expect(page.getByText(/^subtotal$/i)).toBeVisible();
      const linkContinuar = page.getByRole("link", {
        name: /continuar compra/i,
      });
      await expect(linkContinuar).toBeVisible();
      await expect(linkContinuar).not.toHaveAttribute("aria-disabled", "true");
    };

    await verificarEstadoCarrito();

    // Verificar persistencia tras recargar
    await page.reload();
    await verificarEstadoCarrito();
  });
});
