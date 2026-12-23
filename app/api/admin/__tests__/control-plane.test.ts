import { beforeEach, describe, expect, it, vi } from "vitest";
import { EstadoOrden } from "@/lib/generated/prisma/enums";

const mockPrisma = vi.hoisted(() => ({
  ordenCompra: {
    groupBy: vi.fn(),
    count: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  usuario: {
    findUnique: vi.fn(),
  },
  direccion: {
    findUnique: vi.fn(),
  },
}));

const mockValidateApiKey = vi.hoisted(() => vi.fn());
const mockFetchProductoDesdeSeller = vi.hoisted(() => vi.fn());
const mockObtenerAccessTokenVendedor = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/api", () => ({
  validateApiKey: mockValidateApiKey,
  fetchProductoDesdeSeller: mockFetchProductoDesdeSeller,
  obtenerAccessTokenVendedor: mockObtenerAccessTokenVendedor,
}));

import { GET as getMetricas } from "../metricas/route";
import { GET as getUsuario } from "../usuarios/[id]/route";
import { GET as getOrdenes } from "../ordenes/route";
import { GET as getOrdenDetalle } from "../ordenes/[id]/route";
import { POST as postCancelar } from "../ordenes/[id]/cancelar/route";
import { POST as postActivar } from "../ordenes/[id]/activar/route";
import { POST as postReembolsar } from "../ordenes/[id]/reembolsar/route";

describe("Control Plane Admin APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockValidateApiKey.mockReturnValue(true);
    process.env.USE_REAL_API = "false";
  });

  describe("GET /api/admin/metricas", () => {
    it("retorna 401 si x-api-key es inválida", async () => {
      mockValidateApiKey.mockReturnValue(false);
      const res = await getMetricas(new Request("http://localhost/api/admin/metricas"));
      expect(res.status).toBe(401);
    });

    it("retorna objeto plano con usuariosActivos (>1 compra y <30d) y ordenesHoy", async () => {
      const ahora = new Date();
      const hace5Dias = new Date(ahora.getTime() - 5 * 24 * 60 * 60 * 1000);
      const hace45Dias = new Date(ahora.getTime() - 45 * 24 * 60 * 60 * 1000);

      mockPrisma.ordenCompra.groupBy.mockResolvedValue([
        { usuarioId: "u1", _count: { id: 3 }, _max: { createdAt: hace5Dias } },
        { usuarioId: "u2", _count: { id: 1 }, _max: { createdAt: hace5Dias } },
        { usuarioId: "u3", _count: { id: 4 }, _max: { createdAt: hace45Dias } },
      ]);
      mockPrisma.ordenCompra.count.mockResolvedValue(12);

      const res = await getMetricas(new Request("http://localhost/api/admin/metricas"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(Array.isArray(json)).toBe(false);
      expect(json).toEqual({
        usuariosActivos: 1,
        ordenesHoy: 12,
      });
    });
  });

  describe("GET /api/admin/usuarios/[id]", () => {
    it("retorna 404 si el usuario no existe", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue(null);
      const res = await getUsuario(
        new Request("http://localhost/api/admin/usuarios/u_no_existe"),
        { params: Promise.resolve({ id: "u_no_existe" }) },
      );
      expect(res.status).toBe(404);
    });

    it("retorna objeto plano con comprasTotales y direcciones", async () => {
      mockPrisma.usuario.findUnique.mockResolvedValue({
        id: "u1",
        deletedAt: null,
        _count: { compras: 15, direcciones: 3 },
      });

      const res = await getUsuario(
        new Request("http://localhost/api/admin/usuarios/u1"),
        { params: Promise.resolve({ id: "u1" }) },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(Array.isArray(json)).toBe(false);
      expect(json).toEqual({
        comprasTotales: 15,
        direcciones: 3,
      });
    });
  });

  describe("GET /api/admin/ordenes", () => {
    it("retorna lista paginada con filtros q, estadoPago y estadoEnvio", async () => {
      const fecha = new Date("2026-06-25T13:22:15.123Z");
      mockPrisma.ordenCompra.findMany.mockResolvedValue([
        {
          id: "ord_1001",
          usuarioId: "user_1",
          vendedorId: "vend_1",
          createdAt: fecha,
          total: 125000,
          pagoId: "mp_123",
          estado: EstadoOrden.EN_TRANSITO,
        },
      ]);
      mockPrisma.ordenCompra.count.mockResolvedValue(15);

      const res = await getOrdenes(
        new Request(
          "http://localhost/api/admin/ordenes?page=2&limit=10&q=ord_1&estadoPago=PAGADO&estadoEnvio=EN_TRANSITO",
        ),
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(mockPrisma.ordenCompra.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          skip: 10,
          where: expect.objectContaining({
            pagoId: { not: null },
            estado: "EN_TRANSITO",
          }),
        }),
      );
      expect(json).toEqual({
        ordenes: [
          {
            id: "ord_1001",
            compradorId: "user_1",
            vendedorId: "vend_1",
            fecha: fecha.toISOString(),
            total: 125000,
            estadoPago: "PAGADO",
            estadoEnvio: "EN_TRANSITO",
          },
        ],
        totalCount: 15,
        totalPages: 2,
        currentPage: 2,
      });
    });
  });

  describe("GET /api/admin/ordenes/[id]", () => {
    it("retorna objeto plano con detalle de orden (sin array envolvente)", async () => {
      const fecha = new Date("2026-06-25T13:23:14.205Z");
      mockPrisma.ordenCompra.findUnique.mockResolvedValue({
        id: "ord_1",
        usuarioId: "user_1",
        vendedorId: "vend_1",
        direccionId: "dir_1",
        createdAt: fecha,
        total: 125000,
        pagoId: "mp_1",
        envioId: "TRK_1",
        operadorEnvio: "Andreani",
        demoraDias: 4,
        estado: EstadoOrden.ENTREGADO,
        items: [
          {
            productoId: "prod_1",
            nombre: "Dior Sauvage 100ml",
            cantidad: 1,
            precio: 120000,
            imagenUrl: "/images/dior-sauvage.jpg",
          },
        ],
      });
      mockPrisma.direccion.findUnique.mockResolvedValue({
        calle: "Av. Alem",
        altura: "1253",
        localidad: "Bahía Blanca",
        provincia: "Buenos Aires",
      });

      const res = await getOrdenDetalle(
        new Request("http://localhost/api/admin/ordenes/ord_1"),
        { params: Promise.resolve({ id: "ord_1" }) },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(Array.isArray(json)).toBe(false);
      expect(json.id).toBe("ord_1");
      expect(json.items).toHaveLength(1);
      expect(json.envioInfo.trackingId).toBe("TRK_1");
    });
  });

  describe("POST /api/admin/ordenes/[id]/cancelar y /activar", () => {
    it("cancelar retorna objeto plano 200", async () => {
      mockPrisma.ordenCompra.findUnique.mockResolvedValue({ id: "ord_1002" });
      mockPrisma.ordenCompra.update.mockResolvedValue({
        id: "ord_1002",
        estado: EstadoOrden.CANCELADO,
      });

      const res = await postCancelar(
        new Request("http://localhost/api/admin/ordenes/ord_1002/cancelar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_1002" }) },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(Array.isArray(json)).toBe(false);
      expect(json).toEqual({
        status: "success",
        mensaje: "La orden ord_1002 ha sido cancelada exitosamente",
      });
    });

    it("activar retorna objeto plano 200", async () => {
      mockPrisma.ordenCompra.findUnique.mockResolvedValue({ id: "ord_1002" });
      mockPrisma.ordenCompra.update.mockResolvedValue({
        id: "ord_1002",
        estado: EstadoOrden.PAGADO,
      });

      const res = await postActivar(
        new Request("http://localhost/api/admin/ordenes/ord_1002/activar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_1002" }) },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(Array.isArray(json)).toBe(false);
      expect(json).toEqual({
        status: "success",
        mensaje: "La orden ord_1002 ha sido reactivada",
      });
    });
  });

  describe("POST /api/admin/ordenes/[id]/reembolsar", () => {
    it("retorna 404 si la orden no existe", async () => {
      mockPrisma.ordenCompra.findUnique.mockResolvedValue(null);
      const res = await postReembolsar(
        new Request("http://localhost/api/admin/ordenes/ord_404/reembolsar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_404" }) },
      );
      expect(res.status).toBe(404);
    });

    it("retorna 400 si la orden ya estaba cancelada o sin pago", async () => {
      mockPrisma.ordenCompra.findUnique.mockResolvedValue({
        id: "ord_canc",
        estado: EstadoOrden.CANCELADO,
        pagoId: "mp_1",
      });
      const res1 = await postReembolsar(
        new Request("http://localhost/api/admin/ordenes/ord_canc/reembolsar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_canc" }) },
      );
      expect(res1.status).toBe(400);

      mockPrisma.ordenCompra.findUnique.mockResolvedValue({
        id: "ord_pend",
        estado: EstadoOrden.PENDIENTE,
        pagoId: null,
      });
      const res2 = await postReembolsar(
        new Request("http://localhost/api/admin/ordenes/ord_pend/reembolsar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_pend" }) },
      );
      expect(res2.status).toBe(400);
    });

    it("retorna 200 y actualiza a CANCELADO cuando la orden es reembolsable", async () => {
      mockPrisma.ordenCompra.findUnique.mockResolvedValue({
        id: "ord_ok",
        vendedorId: "vend_1",
        estado: EstadoOrden.PAGADO,
        pagoId: "mp_seed_123",
      });
      mockPrisma.ordenCompra.update.mockResolvedValue({
        id: "ord_ok",
        estado: EstadoOrden.CANCELADO,
      });

      const res = await postReembolsar(
        new Request("http://localhost/api/admin/ordenes/ord_ok/reembolsar", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ord_ok" }) },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({
        status: "success",
        mensaje: "Orden reembolsada correctamente",
      });
      expect(mockPrisma.ordenCompra.update).toHaveBeenCalledWith({
        where: { id: "ord_ok" },
        data: { estado: EstadoOrden.CANCELADO },
      });
    });
  });
});
