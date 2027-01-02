import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { centavosAPesos } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { obtenerMapaUsuariosClerk } from "@/lib/services/analytics";
import { NextResponse } from "next/server";

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const limitRaw = Number(searchParams.get("limit")) || 20;
  const limit = Math.min(Math.max(1, Math.floor(limitRaw)), 100);

  const topAgrupado = await prisma.ordenCompra.groupBy({
    by: ["usuarioId"],
    where: {
      estado: {
        notIn: [EstadoOrden.CANCELADO, EstadoOrden.PENDIENTE],
      },
    },
    _count: { id: true },
    _sum: { total: true },
    orderBy: {
      _sum: { total: "desc" },
    },
    take: limit,
  });

  const mapaUsuarios = await obtenerMapaUsuariosClerk(
    topAgrupado.map((u) => u.usuarioId),
  );

  const respuesta = topAgrupado.map((u) => {
    const info = mapaUsuarios.get(u.usuarioId);
    return {
      id: u.usuarioId,
      nombre: info?.nombre || u.usuarioId,
      email: info?.email || "",
      ordenes: u._count.id,
      gastado: Number(centavosAPesos(u._sum.total ?? 0).toFixed(2)),
    };
  });

  return NextResponse.json(respuesta);
});
