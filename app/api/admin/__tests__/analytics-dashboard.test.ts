import { beforeEach, describe, expect, it, vi } from "vitest";
import { EstadoOrden } from "@/lib/generated/prisma/enums";

const mockPrisma = vi.hoisted(() => ({
  ordenCompra: {
    findMany: vi.fn(),
    groupBy: vi.fn(),
  },
  usuario: {
    count: vi.fn(),
  },
}));

const mockValidateApiKey = vi.hoisted(() => vi.fn());
const mockClerkUsers = vi.hoisted(() => ({
  getCount: vi.fn(),
  getUserList: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/api", () => ({
  validateApiKey: mockValidateApiKey,
}));

vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: vi.fn(async () => ({
    users: mockClerkUsers,
  })),
}));

import { GET as getOrdenesPorDia } from "../metricas/ordenes-por-dia/route";
import { GET as getUltimasOrdenes } from "../ordenes/ultimas/route";
import { GET as getUsuariosKpis } from "../metricas/usuarios/kpis/route";
import { GET as getUsuariosRoles } from "../metricas/usuarios/roles/route";
import { GET as getTopCompradores } from "../metricas/usuarios/top-compradores/route";

describe("Analytics Dashboard APIs (1.7 - 1.11)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockValidateApiKey.mockReturnValue(true);
    mockClerkUsers.getUserList.mockResolvedValue({
      data: [
        {
          id: "u1",
          firstName: "Martín",
          lastName: "López",
          username: null,
          emailAddresses: [{ emailAddress: "martin@email.com" }],
        },
      ],
    });
  });

  it("1.7 GET /api/admin/metricas/ordenes-por-dia agrupa por rango=7d", async () => {
    mockPrisma.ordenCompra.findMany.mockResolvedValue([
      {
        id: "o1",
        usuarioId: "u1",
        vendedorId: "v1",
        total: 10000,
        estado: EstadoOrden.ENTREGADO,
        createdAt: new Date(),
      },
    ]);

    const res = await getOrdenesPorDia(
      new Request("http://localhost/api/admin/metricas/ordenes-por-dia?rango=7d"),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveLength(7);
    expect(json[6].ordenes).toBe(1);
  });

  it("1.8 GET /api/admin/ordenes/ultimas soporta limit=-1 y enriquece cliente", async () => {
    mockPrisma.ordenCompra.findMany.mockResolvedValue([
      {
        id: "ORD-001",
        usuarioId: "u1",
        total: 1540000,
        estado: EstadoOrden.ENTREGADO,
        createdAt: new Date("2026-06-25T10:00:00.000Z"),
      },
    ]);

    const res = await getUltimasOrdenes(
      new Request("http://localhost/api/admin/ordenes/ultimas?rango=all&limit=-1"),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockPrisma.ordenCompra.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: undefined }),
    );
    expect(json).toEqual([
      {
        id: "ORD-001",
        cliente: "Martín López",
        fecha: "2026-06-25",
        monto: 15400,
        estado: "ENTREGADO",
      },
    ]);
  });

  it("1.9 GET /api/admin/metricas/usuarios/kpis devuelve nuevosUsuarios en rango acotado y ltv en all", async () => {
    mockClerkUsers.getCount.mockResolvedValue(1250);
    mockPrisma.ordenCompra.groupBy.mockResolvedValueOnce([
      { usuarioId: "u1", _count: { id: 3 } },
    ]); // historicoFinalizadas (res30)
    mockPrisma.ordenCompra.findMany.mockResolvedValue([{ usuarioId: "u1" }]);
    mockPrisma.usuario.count.mockResolvedValue(85);

    const res30 = await getUsuariosKpis(
      new Request("http://localhost/api/admin/metricas/usuarios/kpis?rango=30d"),
    );
    const json30 = await res30.json();
    expect(res30.status).toBe(200);
    expect(json30).toEqual([
      {
        totalUsuarios: 1250,
        nuevosUsuarios: 85,
        compradoresRecurrentes: 1,
      },
    ]);

    mockPrisma.ordenCompra.groupBy
      .mockResolvedValueOnce([{ usuarioId: "u1", _count: { id: 3 } }]) // historicoFinalizadas (resAll)
      .mockResolvedValueOnce([{ usuarioId: "u1", _sum: { total: 1250000 } }]); // gastoPorComprador (resAll)
    const resAll = await getUsuariosKpis(
      new Request("http://localhost/api/admin/metricas/usuarios/kpis?rango=all"),
    );
    const jsonAll = await resAll.json();
    expect(resAll.status).toBe(200);
    expect(jsonAll).toEqual([
      {
        totalUsuarios: 1250,
        ltv: 12500,
        compradoresRecurrentes: 1,
      },
    ]);
  });

  it("1.10 GET /api/admin/metricas/usuarios/roles cuenta compradores y vendedores únicos", async () => {
    const hoy = new Date();
    mockPrisma.ordenCompra.findMany.mockResolvedValue([
      {
        id: "o1",
        usuarioId: "u1",
        vendedorId: "v1",
        total: 10000,
        estado: EstadoOrden.PAGADO,
        createdAt: hoy,
      },
      {
        id: "o2",
        usuarioId: "u1",
        vendedorId: "v2",
        total: 10000,
        estado: EstadoOrden.PAGADO,
        createdAt: hoy,
      },
    ]);

    const res = await getUsuariosRoles(
      new Request("http://localhost/api/admin/metricas/usuarios/roles?rango=7d"),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveLength(7);
    expect(json[6].compradores).toBe(1);
    expect(json[6].vendedores).toBe(2);
  });

  it("1.11 GET /api/admin/metricas/usuarios/top-compradores devuelve ranking en pesos", async () => {
    mockPrisma.ordenCompra.groupBy.mockResolvedValue([
      {
        usuarioId: "u1",
        _count: { id: 12 },
        _sum: { total: 24500000 },
      },
    ]);

    const res = await getTopCompradores(
      new Request("http://localhost/api/admin/metricas/usuarios/top-compradores?limit=10"),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual([
      {
        id: "u1",
        nombre: "Martín López",
        email: "martin@email.com",
        ordenes: 12,
        gastado: 245000,
      },
    ]);
  });
});
