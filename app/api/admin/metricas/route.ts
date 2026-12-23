import { validateApiKey } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { EstadosOrden } from "@/schema/perfume.schema";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  if (!validateApiKey(req)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const ahora = new Date();

    const inicioHoy = new Date(ahora);
    inicioHoy.setHours(0, 0, 0, 0);

    const hace30Dias = new Date(ahora);
    hace30Dias.setDate(hace30Dias.getDate() - 30);

    const [statsPorUsuario, ordenesHoy] = await Promise.all([
      prisma.ordenCompra.groupBy({
        by: ["usuarioId"],
        where: {
          estado: {
            not: EstadosOrden.enum.CANCELADO,
          },
        },
        _count: {
          id: true,
        },
        _max: {
          createdAt: true,
        },
      }),
      prisma.ordenCompra.count({
        where: {
          createdAt: {
            gte: inicioHoy,
          },
        },
      }),
    ]);

    const usuariosActivos = statsPorUsuario.filter(
      (u) =>
        u._count.id > 1 &&
        u._max.createdAt !== null &&
        u._max.createdAt >= hace30Dias,
    ).length;

    return NextResponse.json({
      usuariosActivos,
      ordenesHoy,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
