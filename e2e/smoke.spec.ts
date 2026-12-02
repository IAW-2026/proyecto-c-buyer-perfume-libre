import { test, expect } from "@playwright/test";

test.describe("Smoke Test - Disponibilidad básica de la tienda", () => {
  test("la página principal carga y muestra el título de la tienda", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Perfume Libre|Tienda/i);
  });
});
