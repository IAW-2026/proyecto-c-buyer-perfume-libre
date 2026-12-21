import { expect, Page } from "@playwright/test";

/**
 * Subcaso 0 (Precondición): Limpia todos los productos del carrito desde la UI (/carrito).
 * Espera la confirmación real del servidor en cada eliminación antes de continuar.
 */
export async function limpiarCarrito(page: Page) {
  await page.goto("/carrito");

  // Esperar a que termine de cargar la página del carrito
  await expect(
    page.getByRole("heading", { name: /tu carrito/i }).first(),
  ).toBeVisible({ timeout: 15_000 });

  const headingVacio = page.getByRole("heading", {
    name: /tu carrito de compras está vacío/i,
  });
  const linkBuscarPerfumes = page.getByRole("link", {
    name: /ir a buscar perfumes/i,
  });

  if (await headingVacio.isVisible()) {
    await expect(linkBuscarPerfumes).toBeVisible();
    await expect(linkBuscarPerfumes).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
    return;
  }

  const botonesEliminar = page.getByRole("button", {
    name: /eliminar producto del carrito/i,
  });

  let cantidad = await botonesEliminar.count();
  while (cantidad > 0) {
    await botonesEliminar.first().click();
    // Esperar a que el servidor confirme el borrado y el ítem desaparezca del DOM
    await expect(botonesEliminar).toHaveCount(cantidad - 1, {
      timeout: 15_000,
    });
    cantidad = await botonesEliminar.count();
  }

  // Asegurar estado vacío confirmado y link habilitado antes de salir de /carrito
  await expect(headingVacio).toBeVisible({ timeout: 15_000 });
  await expect(linkBuscarPerfumes).toBeVisible();
  await expect(linkBuscarPerfumes).not.toHaveAttribute("aria-disabled", "true");
}

/**
 * Agrega el producto actualmente abierto en /producto/[slug] al carrito y espera confirmación real.
 */
export async function agregarProductoActualAlCarrito(page: Page) {
  const btnAgregar = page.getByRole("button", {
    name: /agregar al carrito/i,
  });
  await expect(btnAgregar).toBeVisible();
  await btnAgregar.click();

  // Esperar a que la Server Action termine (toast de confirmación visible y botón habilitado)
  await expect(page.getByText("¡Agregado al carrito!")).toBeVisible({
    timeout: 15_000,
  });
  await expect(btnAgregar).toBeEnabled({ timeout: 15_000 });
}

export async function irAlCarritoDesdeHeader(page: Page) {
  await page
    .getByRole("banner")
    .getByRole("link", { name: /^carrito$/i })
    .click();
  await expect(page).toHaveURL(/\/carrito/);
}
