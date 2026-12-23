import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import {
  calcularLimitesRango,
  calcularTendencia,
  parsearRango,
} from "@/lib/services/analytics";
import { NextResponse } from "next/server";

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const rango = parsearRango(searchParams.get("rango"));
  const limites = calcularLimitesRango(rango);

  const actuales = await prisma.ordenCompra.groupBy({
    by: ["usuarioId"],
    where: {
      estado: { not: EstadoOrden.CANCELADO },
      ...(limites.inicio
        ? { createdAt: { gte: limites.inicio, lte: limites.fin } }
        : {}),
    },
  });

  const usuariosActivos = actuales.length;

  if (rango === "all" || !limites.prevInicio || !limites.prevFin) {
    return NextResponse.json([
      {
        usuariosActivos,
        tendencia: null,
      },
    ]);
  }

  const previos = await prisma.ordenCompra.groupBy({
    by: ["usuarioId"],
    where: {
      estado: { not: EstadoOrden.CANCELADO },
      createdAt: {
        gte: limites.prevInicio,
        lt: limites.prevFin,
      },
    },
  });

  return NextResponse.json([
    {
      usuariosActivos,
      tendencia: calcularTendencia(usuariosActivos, previos.length),
    },
  ]);
});
