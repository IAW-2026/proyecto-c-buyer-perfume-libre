import { clerkClient } from "@clerk/nextjs/server";
import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { centavosAPesos } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  calcularLimitesRango,
  parsearRango,
} from "@/lib/services/analytics";
import { NextResponse } from "next/server";

async function obtenerTotalUsuarios(): Promise<number> {
  try {
    const client = await clerkClient();
    return await client.users.getCount();
  } catch (err) {
    console.warn("[analytics/usuarios/kpis] Fallback a Prisma para totalUsuarios:", err);
    return prisma.usuario.count({ where: { deletedAt: null } });
  }
}

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const rango = parsearRango(searchParams.get("rango"));
  const limites = calcularLimitesRango(rango);

  const whereRango = limites.inicio
    ? { createdAt: { gte: limites.inicio, lte: limites.fin } }
    : {};

  const [totalUsuarios, historicoFinalizadas, compradoresEnRango] =
    await Promise.all([
      obtenerTotalUsuarios(),
      prisma.ordenCompra.groupBy({
        by: ["usuarioId"],
        where: { estado: EstadoOrden.ENTREGADO },
        _count: { id: true },
      }),
      prisma.ordenCompra.findMany({
        where: {
          ...whereRango,
          estado: {
            notIn: [EstadoOrden.CANCELADO, EstadoOrden.PENDIENTE],
          },
        },
        select: { usuarioId: true },
        distinct: ["usuarioId"],
      }),
    ]);

  const setEnRango = new Set(compradoresEnRango.map((c) => c.usuarioId));
  const compradoresRecurrentes = historicoFinalizadas.filter(
    (u) => u._count.id >= 2 && setEnRango.has(u.usuarioId),
  ).length;

  if (rango === "all") {
    const gastoPorComprador = await prisma.ordenCompra.groupBy({
      by: ["usuarioId"],
      where: {
        estado: {
          notIn: [EstadoOrden.CANCELADO, EstadoOrden.PENDIENTE],
        },
      },
      _sum: { total: true },
    });

    const totalRevenueCentavos = gastoPorComprador.reduce(
      (acc, g) => acc + (g._sum.total ?? 0),
      0,
    );
    const ltv =
      gastoPorComprador.length > 0
        ? Number(
            centavosAPesos(
              totalRevenueCentavos / gastoPorComprador.length,
            ).toFixed(2),
          )
        : 0;

    return NextResponse.json([
      {
        totalUsuarios,
        ltv,
        compradoresRecurrentes,
      },
    ]);
  }

  const nuevosUsuarios = await prisma.usuario.count({
    where: {
      deletedAt: null,
      ...whereRango,
    },
  });

  return NextResponse.json([
    {
      totalUsuarios,
      nuevosUsuarios,
      compradoresRecurrentes,
    },
  ]);
});
