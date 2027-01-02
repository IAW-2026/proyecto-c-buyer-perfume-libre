import { describe, it, expect, afterEach } from "vitest";
import { validateApiKey, validateCronSecret } from "../api";

describe("lib/api.ts - Validación de API Key y Cron Secret", () => {
  const originalBuyerKey = process.env.BUYER_API_KEY;
  const originalCronSecret = process.env.CRON_SECRET;

  afterEach(() => {
    if (originalBuyerKey === undefined) delete process.env.BUYER_API_KEY;
    else process.env.BUYER_API_KEY = originalBuyerKey;

    if (originalCronSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = originalCronSecret;
  });

  describe("validateApiKey", () => {
    it("rechaza si BUYER_API_KEY no está definida o está vacía", () => {
      delete process.env.BUYER_API_KEY;
      const req = new Request("http://localhost/api/test", {
        headers: { api_key: "undefined" },
      });
      expect(validateApiKey(req)).toBe(false);

      process.env.BUYER_API_KEY = "";
      const reqVacio = new Request("http://localhost/api/test", {
        headers: { api_key: "" },
      });
      expect(validateApiKey(reqVacio)).toBe(false);
    });

    it("acepta únicamente la api_key exacta y rechaza claves distintas", () => {
      process.env.BUYER_API_KEY = "secreto_seguro_123";

      expect(
        validateApiKey(
          new Request("http://localhost/api/test", {
            headers: { "x-api-key": "secreto_seguro_123" },
          }),
        ),
      ).toBe(true);

      expect(
        validateApiKey(
          new Request("http://localhost/api/test", {
            headers: { "api-key": "secreto_seguro_123" },
          }),
        ),
      ).toBe(true);

      expect(
        validateApiKey(
          new Request("http://localhost/api/test", {
            headers: { api_key: "secreto_seguro_123" },
          }),
        ),
      ).toBe(true);

      expect(
        validateApiKey(
          new Request("http://localhost/api/test", {
            headers: { api_key: "secreto_seguro_124" },
          }),
        ),
      ).toBe(false);

      expect(validateApiKey(new Request("http://localhost/api/test"))).toBe(false);
    });
  });

  describe("validateCronSecret", () => {
    it("rechaza 'Bearer undefined' cuando CRON_SECRET falta en el entorno", () => {
      delete process.env.CRON_SECRET;
      const req = new Request("http://localhost/api/cron/limpiar-ordenes", {
        headers: { authorization: "Bearer undefined" },
      });
      expect(validateCronSecret(req)).toBe(false);
    });

    it("acepta el Bearer token exacto y rechaza tokens inválidos", () => {
      process.env.CRON_SECRET = "cron_secret_prod_2026";

      expect(
        validateCronSecret(
          new Request("http://localhost/api/cron/resumenes", {
            headers: { authorization: "Bearer cron_secret_prod_2026" },
          }),
        ),
      ).toBe(true);

      expect(
        validateCronSecret(
          new Request("http://localhost/api/cron/resumenes", {
            headers: { authorization: "Bearer otro" },
          }),
        ),
      ).toBe(false);
    });
  });
});
