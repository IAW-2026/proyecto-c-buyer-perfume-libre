import { expect, Page } from "@playwright/test";

/**
 * Subcaso 0 (Precondición): Limpia todos los productos del carrito desde la UI (/carrito).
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

  if (await headingVacio.isVisible()) {
    await expect(
      page.getByRole("link", { name: /ir a buscar perfumes/i }),
    ).toBeVisible();
    return;
  }

  const botonesEliminar = page.getByRole("button", {
    name: /eliminar producto del carrito/i,
  });

  let cantidad = await botonesEliminar.count();
  while (cantidad > 0) {
    await botonesEliminar.first().click();
    // Esperar a que el ítem desaparezca antes de eliminar el siguiente
    await expect(botonesEliminar).toHaveCount(cantidad - 1, {
      timeout: 10_000,
    });
    cantidad = await botonesEliminar.count();
  }

  await expect(headingVacio).toBeVisible({ timeout: 10_000 });
  await expect(
    page.getByRole("link", { name: /ir a buscar perfumes/i }),
  ).toBeVisible();
}

/**
 * Agrega el producto actualmente abierto en /producto/[slug] al carrito y espera confirmación.
 */
export async function agregarProductoActualAlCarrito(page: Page) {
  const btnAgregar = page.getByRole("button", {
    name: /agregar al carrito/i,
  });
  await expect(btnAgregar).toBeVisible();
  await btnAgregar.click();

  // Esperar a que la Server Action termine (toast de confirmación visible y botón habilitado)
  await expect(page.getByText("¡Agregado al carrito!")).toBeVisible({
    timeout: 10_000,
  });
  await expect(btnAgregar).toBeEnabled();
}
