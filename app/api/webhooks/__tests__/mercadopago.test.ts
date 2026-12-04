import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { validarFirmaMercadoPago, POST } from "../mercadopago/route";

// Mock de servicios de órdenes invocados por el webhook
const mockAprobarOrden = vi.fn();
const mockRechazarOrden = vi.fn();
vi.mock("@/lib/services/ordenes", () => ({
  aprobarOrden: (ordenId: string, paymentId: string) => mockAprobarOrden(ordenId, paymentId),
  rechazarOrden: (ordenId: string, paymentId: string) => mockRechazarOrden(ordenId, paymentId),
}));

// Mock del SDK de Mercado Pago
const mockPaymentGet = vi.fn();
vi.mock("mercadopago", () => {
  return {
    MercadoPagoConfig: vi.fn(),
    Payment: vi.fn().mockImplementation(() => ({
      get: (param: { id: string }) => mockPaymentGet(param),
    })),
  };
});

describe("app/api/webhooks/mercadopago/route.ts - Seguridad HMAC y Procesamiento de Webhook", () => {
  const secretPrueba = "test_webhook_secret_perfume_2026";
  const dataId = "123456789";
  const xRequestId = "req_uuid_test_987";
  const ts = Math.floor(Date.now() / 1000).toString();

  // Helper para generar una firma HMAC-SHA256 oficial válida
  function generarFirmaValida(dId: string, reqId: string, timestamp: string, secret: string) {
    const manifest = `id:${dId};request-id:${reqId};ts:${timestamp};`;
    const hashV1 = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
    return `ts=${timestamp},v1=${hashV1}`;
  }

  beforeEach(() => {
    mockAprobarOrden.mockReset();
    mockRechazarOrden.mockReset();
    mockPaymentGet.mockReset();
    process.env.MP_WEBHOOK_SECRET = secretPrueba;
    process.env.MP_ACCESS_TOKEN = "test_mp_access_token_2026";
  });

  describe("validarFirmaMercadoPago", () => {
    it("valida exitosamente una firma HMAC-SHA256 correcta", () => {
      const xSignature = generarFirmaValida(dataId, xRequestId, ts, secretPrueba);

      const res = validarFirmaMercadoPago({
        xSignature,
        xRequestId,
        dataId,
        secret: secretPrueba,
      });

      expect(res.valida).toBe(true);
    });

    it("rechaza si falta alguno de los parámetros obligatorios", () => {
      expect(
        validarFirmaMercadoPago({
          xSignature: null,
          xRequestId,
          dataId,
          secret: secretPrueba,
        }).valida,
      ).toBe(false);

      expect(
        validarFirmaMercadoPago({
          xSignature: "ts=123,v1=abc",
          xRequestId: null,
          dataId,
          secret: secretPrueba,
        }).valida,
      ).toBe(false);

      expect(
        validarFirmaMercadoPago({
          xSignature: "ts=123,v1=abc",
          xRequestId,
          dataId: null,
          secret: secretPrueba,
        }).valida,
      ).toBe(false);
    });

    it("rechaza si la firma fue alterada o proviene de un secret diferente", () => {
      const xSignatureAlterada = generarFirmaValida(
        dataId,
        xRequestId,
        ts,
        "otro_secret_atacante",
      );

      const res = validarFirmaMercadoPago({
        xSignature: xSignatureAlterada,
        xRequestId,
        dataId,
        secret: secretPrueba,
      });

      expect(res.valida).toBe(false);
      expect(res.razon).toMatch(/no coincide con v1/i);
    });

    it("rechaza si el dataId en el manifiesto no coincide con el payload", () => {
      // Firma generada para ID legítimo
      const xSignature = generarFirmaValida(dataId, xRequestId, ts, secretPrueba);

      // Petición intentando suplantar con otro dataId
      const res = validarFirmaMercadoPago({
        xSignature,
        xRequestId,
        dataId: "999999999", // dataId adulterado
        secret: secretPrueba,
      });

      expect(res.valida).toBe(false);
    });

    it("rechaza firmas válidas con timestamp expirado (protección contra replay)", () => {
      const tsExpirado = Math.floor((Date.now() - 20 * 60 * 1000) / 1000).toString();
      const xSignature = generarFirmaValida(dataId, xRequestId, tsExpirado, secretPrueba);

      const res = validarFirmaMercadoPago({
        xSignature,
        xRequestId,
        dataId,
        secret: secretPrueba,
      });

      expect(res.valida).toBe(false);
      expect(res.razon).toMatch(/expirado/i);
    });
  });

  describe("POST Route Handler", () => {
    it("responde 401 Unauthorized si la firma es inválida", async () => {
      const req = new Request("http://localhost/api/webhooks/mercadopago?data.id=123", {
        method: "POST",
        headers: {
          "x-signature": "ts=1,v1=invalido",
          "x-request-id": "req-1",
        },
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Firma inválida");
      expect(mockAprobarOrden).not.toHaveBeenCalled();
    });

    it("procesa exitosamente un pago aprobado llamando a aprobarOrden", async () => {
      const paymentId = "payment_998877";
      const xSignature = generarFirmaValida(paymentId, xRequestId, ts, secretPrueba);

      mockPaymentGet.mockResolvedValue({
        status: "approved",
        external_reference: "orden_perfume_123",
      });

      const req = new Request(
        `http://localhost/api/webhooks/mercadopago?data.id=${paymentId}`,
        {
          method: "POST",
          headers: {
            "x-signature": xSignature,
            "x-request-id": xRequestId,
            "content-type": "application/json",
          },
          body: JSON.stringify({ type: "payment", data: { id: paymentId } }),
        },
      );

      const res = await POST(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(mockAprobarOrden).toHaveBeenCalledWith("orden_perfume_123", paymentId);
      expect(mockRechazarOrden).not.toHaveBeenCalled();
    });

    it("procesa un pago rechazado llamando a rechazarOrden", async () => {
      const paymentId = "payment_rejected_111";
      const xSignature = generarFirmaValida(paymentId, xRequestId, ts, secretPrueba);

      mockPaymentGet.mockResolvedValue({
        status: "rejected",
        external_reference: "orden_perfume_456",
      });

      const req = new Request(
        `http://localhost/api/webhooks/mercadopago?data.id=${paymentId}`,
        {
          method: "POST",
          headers: {
            "x-signature": xSignature,
            "x-request-id": xRequestId,
            "content-type": "application/json",
          },
          body: JSON.stringify({ type: "payment", data: { id: paymentId } }),
        },
      );

      const res = await POST(req);
      expect(res.status).toBe(200);
      expect(mockRechazarOrden).toHaveBeenCalledWith("orden_perfume_456", paymentId);
      expect(mockAprobarOrden).not.toHaveBeenCalled();
    });
  });
});
