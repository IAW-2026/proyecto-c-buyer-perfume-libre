import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  httpClient,
  HttpTimeoutError,
  HttpNotFoundError,
  HttpResponseValidationError,
} from "../http-client";
import { z } from "zod";

describe("lib/http-client.ts - Cliente HTTP Resiliente", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("adjunta correlationId a los headers de la solicitud", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    globalThis.fetch = fetchMock;

    await httpClient({
      url: "https://api.seller.com/status",
      service: "SellerAPI",
      operation: "checkStatus",
      correlationId: "cid-prueba-12345",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = fetchMock.mock.calls[0][0];
    const calledInit = fetchMock.mock.calls[0][1];
    expect(calledUrl).toBe("https://api.seller.com/status");
    expect(calledInit.headers.get("x-correlation-id")).toBe("cid-prueba-12345");
    expect(calledInit.headers.get("x-request-id")).toBe("cid-prueba-12345");
  });

  it("valida la respuesta contra un esquema Zod y arroja HttpResponseValidationError si difiere", async () => {
    const schema = z.object({
      productoId: z.string(),
      precioCentavos: z.number().positive(),
    });

    // Respuesta del microservicio externo con tipo de dato incorrecto
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ productoId: "prod_1", precioCentavos: "precio_en_string" }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    await expect(
      httpClient({
        url: "https://api.seller.com/productos/prod_1",
        service: "SellerAPI",
        operation: "getProducto",
        schema,
      }),
    ).rejects.toThrow(HttpResponseValidationError);
  });

  it("mapea respuestas 404 a HttpNotFoundError tipado", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "No encontrado" }), {
        status: 404,
        statusText: "Not Found",
      }),
    );

    await expect(
      httpClient({
        url: "https://api.shipping.com/envios/999",
        service: "ShippingAPI",
        operation: "getEnvio",
      }),
    ).rejects.toThrow(HttpNotFoundError);
  });

  it("aborta y arroja HttpTimeoutError cuando la solicitud excede el timeout configurado", async () => {
    // Simula una llamada que tarda más de lo permitido
    globalThis.fetch = vi.fn().mockImplementation((_url, options) => {
      return new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () => {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    });

    await expect(
      httpClient({
        url: "https://api.lenta.com/items",
        service: "SlowAPI",
        operation: "getItems",
        timeoutMs: 50, // Timeout muy corto para la prueba
        retry: { maxRetries: 0 },
      }),
    ).rejects.toThrow(HttpTimeoutError);
  });
});
