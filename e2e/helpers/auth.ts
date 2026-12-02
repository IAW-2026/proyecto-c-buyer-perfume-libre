import { expect, Page } from "@playwright/test";

/**
 * Inicia sesión desde el modal de Clerk abriéndolo con el botón "Ingresar" del header.
 * Maneja tanto formularios de 1 o 2 pasos como la verificación opcional de nuevo dispositivo (424242).
 */
export async function iniciarSesionDesdeHeader(
  page: Page,
  email: string,
  password: string,
) {
  await page.goto("/");

  const botonIngresar = page.getByRole("button", { name: /^ingresar$/i });
  await expect(botonIngresar).toBeVisible();
  await botonIngresar.click();

  // Completar email en el modal de Clerk
  const emailInput = page
    .getByLabel(/email address/i)
    .or(page.getByPlaceholder(/enter your email address/i));
  await expect(emailInput).toBeVisible({ timeout: 15_000 });
  await emailInput.fill(email);

  const passwordInput = page
    .getByLabel(/^password$/i)
    .or(page.getByPlaceholder(/enter your password/i));

  const botonContinue = page.getByRole("button", { name: /^continue$/i });

  // Algunos flujos de Clerk muestran Email + Password juntos y otros en 2 pasos
  if (await passwordInput.isVisible()) {
    await passwordInput.fill(password);
    await botonContinue.click();
  } else {
    await botonContinue.click();
    await expect(passwordInput).toBeVisible({ timeout: 15_000 });
    await passwordInput.fill(password);
    await page.getByRole("button", { name: /^continue$/i }).click();
  }

  // Verificar si aparece la pantalla opcional de verificación por nuevo dispositivo ("Check your email")
  const checkEmailHeading = page.getByRole("heading", {
    name: /check your email/i,
  });
  const userButton = getUserButtonLocator(page);

  await expect(userButton.or(checkEmailHeading)).toBeVisible({
    timeout: 20_000,
  });

  // a veces clerk falla en renderizar el input de código de verificación si se hace click demasiado rápido
  await page.waitForTimeout(1_000);

  if (await checkEmailHeading.isVisible()) {
    await completarCodigoVerificacion(page, "424242");
  }

  // Confirmar sesión iniciada: desaparece "Ingresar" y aparece el avatar de Clerk (<UserButton />)
  await expect(botonIngresar).toBeHidden({ timeout: 20_000 });
  await expect(userButton).toBeVisible({ timeout: 20_000 });
}

/**
 * Cierra la sesión activa usando el <UserButton /> de Clerk en el header.
 */
export async function cerrarSesion(page: Page) {
  const userButton = getUserButtonLocator(page);
  await expect(userButton).toBeVisible();
  await userButton.click();

  const signOutOption = page
    .getByRole("menuitem", { name: /sign out/i })
    .or(page.getByRole("button", { name: /sign out/i }))
    .or(page.getByText(/^sign out$/i));

  await expect(signOutOption).toBeVisible({ timeout: 10_000 });
  await signOutOption.click();

  // Esperar a que finalice el estado intermedio "Cerrando sesión..." y Clerk confirme el cierre real
  await expect(
    page.getByRole("button", { name: /cerrando sesión/i }),
  ).toBeHidden({ timeout: 20_000 });

  // Confirmar vuelta a estado anónimo con cookies revocadas
  await expect(page.getByRole("button", { name: /^ingresar$/i })).toBeVisible({
    timeout: 20_000,
  });
}

/**
 * Localiza el trigger de <UserButton /> de Clerk de forma resiliente.
 */
export function getUserButtonLocator(page: Page) {
  return page
    .getByRole("button", { name: /open user/i })
    .or(page.locator("button.cl-userButtonTrigger"));
}

async function completarCodigoVerificacion(page: Page, codigo: string) {
  const avisoEnviarCodigo = page.getByText(
    /you need to send a verification code/i,
  );
  if (await avisoEnviarCodigo.isVisible()) {
    const resendBtn = page.getByRole("button", { name: /resend/i });
    await expect(resendBtn).toBeEnabled({ timeout: 10_000 });
    await resendBtn.click();
  }

  // Clerk puede renderizar 6 inputs individuales (uno por dígito) o un input único de código
  const otpInputs = page.locator(
    'input[autocomplete="one-time-code"], input[aria-label*="verification code" i], input[inputmode="numeric"]',
  );
  const count = await otpInputs.count();

  if (count >= 6) {
    for (let i = 0; i < 6; i++) {
      await otpInputs.nth(i).fill(codigo[i]);
    }
  } else if (count >= 1) {
    await otpInputs.first().fill(codigo);
  } else {
    // Fallback por teclado si el foco ya está en el primer casillero OTP
    await page.keyboard.type(codigo);
  }

  const continueBtn = page.getByRole("button", { name: /^continue$/i });
  if (await continueBtn.isVisible()) {
    await continueBtn.click();
  }
}
