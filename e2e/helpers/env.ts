/**
 * Helper centralizado para leer y validar las variables de entorno de pruebas E2E (.env.test).
 */

function requireEnv(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor || valor.trim() === "") {
    throw new Error(
      `Falta la variable de entorno requerida "${nombre}". Revisá tu archivo .env.test en la raíz del proyecto.`,
    );
  }
  return valor.trim();
}

export function getBuyerCredentials() {
  return {
    email: requireEnv("E2E_BUYER_EMAIL"),
    password: requireEnv("E2E_BUYER_PASSWORD"),
  };
}

export function getAdminCredentials() {
  return {
    email: requireEnv("E2E_ADMIN_EMAIL"),
    password: requireEnv("E2E_ADMIN_PASSWORD"),
  };
}

export function getMercadoPagoTestCard() {
  return {
    cardNumber: requireEnv("E2E_MP_DEBIT_CARD_NUMBER"),
    expiry: requireEnv("E2E_MP_EXPIRY"),
    cvv: requireEnv("E2E_MP_CVV"),
    cardholderName: requireEnv("E2E_MP_CARDHOLDER_NAME"),
    dni: requireEnv("E2E_MP_DNI"),
    email: requireEnv("E2E_MP_EMAIL"),
  };
}
