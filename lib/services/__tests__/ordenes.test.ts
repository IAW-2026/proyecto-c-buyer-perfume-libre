import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  verificarOrdenParaPago,
  aprobarOrden,
  obtenerEstadoOrdenDeUsuario,
  obtenerItemsOrdenParaSeller,
} from "../ordenes";
import { EstadoOrden } from "@/lib/generated/prisma/client";
import { prismaMock } from "@/tests/helpers/prisma-mock";
import { NotFoundError } from "@/lib/errors/domain-errors";

const mockGenerarOrdenEnvio = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    generarOrdenEnvio: (...args: unknown[]) => mockGenerarOrdenEnvio(...args),
  };
});

describe("lib/services/ordenes.ts - Servicios internos de órdenes", () => {
  beforeEach(() => {
    mockGenerarOrdenEnvio.mockReset();
  });

  it("verificarOrdenParaPago devuelve 403 si la orden pertenece a otro usuario", async () => {
    prismaMock.ordenCompra.findUnique.mockResolvedValue({
      id: "ord_1",
      usuarioId: "dueno_real",
      vendedorId: "vend_1",
      total: 10000,
      estado: EstadoOrden.PENDIENTE,
      pagoId: null,
    });

    const res = await verificarOrdenParaPago("ord_1", "atacante");

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.status).toBe(403);
    }
  });

  it("aprobarOrden es idempotente cuando la orden ya está PAGADA y tiene envío", async () => {
    prismaMock.ordenCompra.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "ord_1",
        estado: EstadoOrden.PAGADO,
        pagoId: "pago_123",
        envioId: "envio_123",
      });

    const res = await aprobarOrden("ord_1", "pago_123");

    expect(res).toEqual({
      success: true,
      yaProcesada: true,
      envioId: "envio_123",
    });
    expect(mockGenerarOrdenEnvio).not.toHaveBeenCalled();
  });

  it("obtenerEstadoOrdenDeUsuario filtra por ordenId y usuarioId", async () => {
    prismaMock.ordenCompra.findFirst.mockResolvedValue({
      estado: EstadoOrden.PAGADO,
    });

    const res = await obtenerEstadoOrdenDeUsuario("ord_1", "user_1");

    expect(res).toEqual({ estado: EstadoOrden.PAGADO });
    expect(prismaMock.ordenCompra.findFirst).toHaveBeenCalledWith({
      where: {
        id: "ord_1",
        usuarioId: "user_1",
      },
      select: {
        estado: true,
      },
    });
  });

  it("obtenerItemsOrdenParaSeller lanza NotFoundError si la orden no existe", async () => {
    prismaMock.ordenCompra.findUnique.mockResolvedValue(null);

    await expect(obtenerItemsOrdenParaSeller("ord_inexistente")).rejects.toThrow(
      NotFoundError,
    );
  });
});
