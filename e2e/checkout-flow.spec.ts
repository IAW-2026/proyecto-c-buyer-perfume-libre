import { test, expect, Page } from "@playwright/test";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { getBuyerCredentials, getMercadoPagoTestCard } from "./helpers/env";
import { iniciarSesionDesdeHeader } from "./helpers/auth";
import {
  limpiarCarrito,
  agregarProductoActualAlCarrito,
  irAlCarritoDesdeHeader,
} from "./helpers/cart";

/*
 * TODO: Quitar valores mockeados por ejemplo el precio del producto
 * y reemplazarlos por valores extraídos de la página en tiempo real.
 */

test.describe("Caso 5: Flujo Crítico de Compra (Golden Path)", () => {
  test("completa el flujo de compra end-to-end contra Mercado Pago Sandbox y verifica el pedido", async ({
    page,
  }) => {
    // Tiempo amplio por interacciones con Clerk, DB y Payment Brick de Mercado Pago
    test.setTimeout(120_000);

    const { email, password } = getBuyerCredentials();
    const mpCard = getMercadoPagoTestCard();

    // Precondiciones: Sesión iniciada, carrito limpio y Carolina Herrera Good Girl agregado
    await iniciarSesionDesdeHeader(page, email, password);
    await limpiarCarrito(page);

    await page.goto("/");
    const buscador = page.getByPlaceholder("Buscar marcas, notas olfativas...");
    await buscador.fill("Carolina Herrera Good Girl");
    await buscador.press("Enter");

    await page
      .getByRole("link", { name: /carolina herrera good girl/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/producto\/carolina-herrera-good-girl-3/);
    await expect(page.getByText(/\$\s*145\.000/).first()).toBeVisible();

    await agregarProductoActualAlCarrito(page);
    await irAlCarritoDesdeHeader(page);

    // 1. En /carrito, verificar que no haya mutación pendiente y hacer clic en "Continuar compra"
    const linkContinuar = page.getByRole("link", {
      name: /continuar compra/i,
    });
    await expect(linkContinuar).toBeVisible();
    await expect(linkContinuar).not.toHaveAttribute("aria-disabled", "true");
    await linkContinuar.click();

    // 2. Verificar redirección a /checkout/envio?items=... y continuar con dirección preseleccionada
    await expect(page).toHaveURL(/\/checkout\/envio/);
    await expect(
      page.getByRole("heading", { name: /dirección de entrega/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /continuar compra/i }).click();

    // 3. Verificar redirección a /checkout/metodo-envio y confirmar Correo Argentino ($ 3.500)
    await expect(page).toHaveURL(/\/checkout\/metodo-envio/);
    await expect(
      page.getByRole("heading", { name: /elegí el envío/i }),
    ).toBeVisible();
    await expect(page.getByText(/correo argentino/i)).toBeVisible();
    await expect(page.getByText(/\$\s*3\.500/)).toBeVisible();
    await page.getByRole("button", { name: /confirmar envío/i }).click();

    // 4. Verificar redirección a /checkout/confirmacion?ordenId=... y extraer ordenId
    await expect(page).toHaveURL(/\/checkout\/confirmacion\?ordenId=/, {
      timeout: 20_000,
    });
    await expect(
      page.getByRole("heading", { name: /revisa y confirma tu orden/i }),
    ).toBeVisible();

    const ordenId = new URL(page.url()).searchParams.get("ordenId");
    expect(ordenId).toBeTruthy();

    // 5. Verificar artículos y montos en confirmación
    await expect(page.getByText(/artículos en la orden/i)).toBeVisible();
    await expect(page.getByText(/carolina herrera good girl/i)).toBeVisible();
    await expect(page.getByText(/cantidad:\s*1/i)).toBeVisible();

    await expect(
      page.getByRole("heading", { name: /resumen de cuenta/i }),
    ).toBeVisible();
    await expect(page.getByText(/subtotal productos/i)).toBeVisible();
    await expect(page.getByText(/\$\s*145\.000/).first()).toBeVisible();
    await expect(page.getByText(/costo de envío/i)).toBeVisible();
    await expect(page.getByText(/\$\s*3\.500/).first()).toBeVisible();
    await expect(
      page.getByText(/total a pagar/i).filter({ visible: true }),
    ).toBeVisible();
    await expect(page.getByText(/\$\s*148\.500/).first()).toBeVisible();

    // 6. Ir a /checkout/pago?ordenId=...
    await page.getByRole("link", { name: /pagar de forma segura/i }).click();

    // 7. Verificar carga del Payment Brick de Mercado Pago
    await expect(page).toHaveURL(
      new RegExp(`/checkout/pago\\?ordenId=${ordenId}`),
    );
    await expect(page.getByText("Conectando pasarela segura...")).toBeHidden({
      timeout: 30_000,
    });
    await expect(
      page.getByRole("heading", { name: /^medios de pago$/i }),
    ).toBeVisible({
      timeout: 30_000,
    });

    // 8. Verificar tarjeta derecha "Resumen de tu orden"
    const codigoOrden = `#${ordenId!.slice(0, 8)}`;

    await expect(
      page.getByText(/resumen de tu orden/i).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page.getByText(codigoOrden).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page
        .getByText(/\$\s*145\.000/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      page
        .getByText(/\$\s*3\.500/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      page
        .getByText(/\$\s*148\.500/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();

    // 9. Seleccionar "Tarjeta de débito" y completar formulario Sandbox de Mercado Pago
    await page.getByText("Tarjeta de débito", { exact: false }).first().click();

    await completarCampoIframeMP(
      page,
      'iframe[name="cardNumber"], iframe[title*="número" i], iframe[title*="card number" i], iframe[src*="cardNumber" i]',
      mpCard.cardNumber,
      /número de tarjeta|card number|1234/i,
    );
    await completarCampoIframeMP(
      page,
      'iframe[name="expirationDate"], iframe[title*="vencimiento" i], iframe[title*="expiration" i], iframe[src*="expirationDate" i]',
      mpCard.expiry,
      /vencimiento|expiration|mm\/aa/i,
    );
    await completarCampoIframeMP(
      page,
      'iframe[name="securityCode"], iframe[title*="seguridad" i], iframe[title*="security" i], iframe[src*="securityCode" i]',
      mpCard.cvv,
      /código de seguridad|security code|cvv|123/i,
    );

    // Campos fuera de iframe del Brick
    const cardholderInput = page
      .locator('input[name="cardholderName"]')
      .or(page.getByLabel(/nombre del titular/i))
      .or(page.getByPlaceholder(/maría lópez/i));
    await expect(cardholderInput.first()).toBeVisible();
    await cardholderInput.first().fill(mpCard.cardholderName);

    const docTypeSelect = page
      .locator('select[name="identificationType"]')
      .or(page.getByLabel(/tipo de documento/i));
    if (await docTypeSelect.first().isVisible()) {
      await docTypeSelect.first().selectOption("DNI");
    }

    const dniInput = page
      .getByPlaceholder("99999999")
      .or(page.locator('input[name="identificationNumber"]'))
      .or(page.getByLabel(/documento/i))
      .first();
    await expect(dniInput).toBeVisible();
    await dniInput.fill(mpCard.dni);

    const emailMPInput = page
      .getByPlaceholder(/ejemplo@email\.com/i)
      .or(page.locator('input[name="email"]'))
      .or(page.getByLabel(/e-?mail/i))
      .first();
    await expect(emailMPInput).toBeVisible();
    await emailMPInput.fill(mpCard.email);

    const avisoIncompleto = page.getByText(
      /completa todos los datos para continuar/i,
    );
    if (await avisoIncompleto.isVisible()) {
      await expect(avisoIncompleto).toBeHidden({ timeout: 10_000 });
    }

    const botonPagar = page.getByRole("button", { name: /^pagar$/i });
    await expect(botonPagar).toBeEnabled({ timeout: 10_000 });
    await botonPagar.click();

    // 11. Esperar redirección a /checkout/resultado?payment_id=...&ordenId=<ordenId>
    await expect(page).toHaveURL(
      new RegExp(`/checkout/resultado\\?payment_id=.*&ordenId=${ordenId}`),
      { timeout: 30_000 },
    );

    await expect(
      page.getByRole("heading", { name: /resumen de tu transacción/i }),
    ).toBeVisible();
    await expect(page.getByText(/tu pago fue aprobado/i)).toBeVisible({
      timeout: 25_000,
    });
    await expect(
      page
        .getByText(/\$\s*148\.500(?:,00)?/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible({
      timeout: 15_000,
    });

    // 12. Clic en "Ver mis pedidos" -> /compras
    await page.getByRole("link", { name: /ver mis pedidos/i }).click();
    await expect(page).toHaveURL(/\/compras/);

    // Resultado esperado en /compras
    await expect(
      page.getByRole("heading", { name: /historial de pedidos/i }),
    ).toBeVisible();

    const fechaHoyEsperada = format(new Date(), "d 'de' MMMM, yyyy", {
      locale: es,
    });
    await expect(
      page.getByText(new RegExp(fechaHoyEsperada, "i")).first(),
    ).toBeVisible();
    await expect(page.getByText(/^pagado$/i).first()).toBeVisible();
    await expect(
      page.getByText(/carolina herrera good girl/i).first(),
    ).toBeVisible();
    await expect(page.getByText(/unidad:\s*1/i).first()).toBeVisible();

    // Al volver a /carrito, debe estar vacío
    await page.goto("/carrito");
    await expect(
      page.getByRole("heading", { name: /tu carrito de compras está vacío/i }),
    ).toBeVisible();
  });
});

async function completarCampoIframeMP(
  page: Page,
  iframeSelector: string,
  valor: string,
  campoHint?: RegExp,
) {
  const frame = page.frameLocator(iframeSelector).first();
  const input = campoHint
    ? frame
        .getByLabel(campoHint)
        .or(frame.getByPlaceholder(campoHint))
        .or(frame.locator("input:not(.hide)"))
        .first()
    : frame.locator("input:not(.hide)").first();

  await expect(input).toBeVisible({ timeout: 20_000 });
  await input.click();
  await input.pressSequentially(valor, { delay: 50 });
  await input.blur();
}
