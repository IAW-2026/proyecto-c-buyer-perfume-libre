import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { GET } from "../route";
import { EstadoOrden, RolUsuario } from "@/lib/generated/prisma/client";
import {
  mockAdmin,
  mockUnauthenticated,
  mockUser,
} from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";

describe("app/api/analytics/route.ts - Autorización, Enums y Métricas", () => {
  const originalBuyerApiKey = process.env.BUYER_API_KEY;

  beforeEach(() => {
    mockUnauthenticated();
    process.env.BUYER_API_KEY = "test_buyer_api_key_2026";
  });

  afterEach(() => {
    if (originalBuyerApiKey === undefined) {
      delete process.env.BUYER_API_KEY;
    } else {
      process.env.BUYER_API_KEY = originalBuyerApiKey;
    }
  });

  it("responde 401 si no hay sesión ni api_key", async () => {
    const req = new Request("http://localhost/api/analytics");
    const res = await GET(req);

    expect(res.status).toBe(401);
    expect(prismaMock.usuario.count).not.toHaveBeenCalled();
  });

  it("responde 403 si el usuario autenticado no es ADMIN", async () => {
    mockUser("user_comprador_1", "USER");
    prismaMock.usuario.findUnique.mockResolvedValue({ rol: RolUsuario.USER });

    const req = new Request("http://localhost/api/analytics");
    const res = await GET(req);

    expect(res.status).toBe(403);
    expect(prismaMock.ordenCompra.findMany).not.toHaveBeenCalled();
  });

  it("responde 401 si el header api_key es inválido o BUYER_API_KEY falta", async () => {
    const reqInvalida = new Request("http://localhost/api/analytics", {
      headers: { api_key: "clave_incorrecta" },
    });
    const res1 = await GET(reqInvalida);
    expect(res1.status).toBe(401);

    delete process.env.BUYER_API_KEY;
    const reqSinEnv = new Request("http://localhost/api/analytics", {
      headers: { api_key: "" },
    });
    const res2 = await GET(reqSinEnv);
    expect(res2.status).toBe(401);
  });

  it("permite acceso a ADMIN y consulta Prisma con valores válidos del enum EstadoOrden", async () => {
    mockAdmin("admin_1");

    prismaMock.usuario.count.mockResolvedValue(12);
    prismaMock.ordenCompra.findMany.mockResolvedValue([
      {
        id: "ord_1",
        total: 15000,
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
      },
      {
        id: "ord_2",
        total: 25000,
        createdAt: new Date("2026-12-01T18:00:00.000Z"),
      },
      {
        id: "ord_3",
        total: 10000,
        createdAt: new Date("2026-12-02T12:00:00.000Z"),
      },
    ]);
    prismaMock.ordenCompra.count.mockResolvedValue(2);

    const req = new Request("http://localhost/api/analytics?days=30");
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data).toEqual({
      totalUsers: 12,
      totalOrders: 5,
      completedOrders: 3,
      canceledOrders: 2,
      totalRevenue: 50000,
      chartData: [
        { date: "2026-12-01", revenue: 40000 },
        { date: "2026-12-02", revenue: 10000 },
      ],
    });

    expect(prismaMock.ordenCompra.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          estado: {
            in: [
              EstadoOrden.PAGADO,
              EstadoOrden.PREPARANDO,
              EstadoOrden.EN_TRANSITO,
              EstadoOrden.ENTREGADO,
            ],
          },
        }),
      }),
    );

    expect(prismaMock.ordenCompra.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          estado: EstadoOrden.CANCELADO,
        }),
      }),
    );
  });

  it("permite acceso con api_key válida sin sesión de usuario", async () => {
    prismaMock.usuario.count.mockResolvedValue(1);
    prismaMock.ordenCompra.findMany.mockResolvedValue([]);
    prismaMock.ordenCompra.count.mockResolvedValue(0);

    const req = new Request("http://localhost/api/analytics?days=0", {
      headers: { api_key: "test_buyer_api_key_2026" },
    });
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.totalUsers).toBe(1);
    expect(data.totalOrders).toBe(0);
  });
});
