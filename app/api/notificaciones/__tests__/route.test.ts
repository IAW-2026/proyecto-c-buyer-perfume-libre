import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { POST } from "../route";
import { EstadoOrden } from "@/lib/generated/prisma/client";
import { prismaMock } from "@/tests/helpers/prisma-mock";

describe("app/api/notificaciones/route.ts - Validación de API Key y EstadoOrden", () => {
  const originalBuyerApiKey = process.env.BUYER_API_KEY;

  beforeEach(() => {
    process.env.BUYER_API_KEY = "test_buyer_api_key_2026";
  });

  afterEach(() => {
    if (originalBuyerApiKey === undefined) {
      delete process.env.BUYER_API_KEY;
    } else {
      process.env.BUYER_API_KEY = originalBuyerApiKey;
    }
  });

  it("responde 401 si la api_key es inválida o falta", async () => {
    const req = new Request("http://localhost/api/notificaciones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tracking_id: "TRK-123",
        estado: EstadoOrden.EN_TRANSITO,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(prismaMock.ordenCompra.update).not.toHaveBeenCalled();
  });

  it("responde 400 si el estado no pertenece al enum EstadoOrden", async () => {
    const req = new Request("http://localhost/api/notificaciones", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        api_key: "test_buyer_api_key_2026",
      },
      body: JSON.stringify({
        tracking_id: "TRK-123",
        estado: "En camino",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(prismaMock.ordenCompra.update).not.toHaveBeenCalled();
  });

  it("actualiza la orden cuando recibe un EstadoOrden válido", async () => {
    prismaMock.ordenCompra.update.mockResolvedValue({
      id: "ord_1",
      estado: EstadoOrden.ENTREGADO,
    });

    const req = new Request("http://localhost/api/notificaciones", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        api_key: "test_buyer_api_key_2026",
      },
      body: JSON.stringify({
        tracking_id: "TRK-123",
        estado: EstadoOrden.ENTREGADO,
        fecha: "2026-12-04T19:00:00.000Z",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(prismaMock.ordenCompra.update).toHaveBeenCalledWith({
      where: { envioId: "TRK-123" },
      data: { estado: EstadoOrden.ENTREGADO },
    });
  });
});
