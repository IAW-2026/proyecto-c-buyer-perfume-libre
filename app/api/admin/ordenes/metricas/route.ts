import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { centavosAPesos } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  calcularTendencia,
  obtenerResumenOrdenesPorRango,
  parsearRango,
} from "@/lib/services/analytics";
import { NextResponse } from "next/server";

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const rango = parsearRango(searchParams.get("rango"));

  const { limites, total, revenue, esValidaParaRevenue } =
    await obtenerResumenOrdenesPorRango(rango);

  if (rango === "all" || !limites.prevInicio || !limites.prevFin) {
    return NextResponse.json([
      {
        total,
        tendencia: null,
        revenue,
        tendenciaRevenue: null,
      },
    ]);
  }

  const ordenesPrevias = await prisma.ordenCompra.findMany({
    where: {
      createdAt: {
        gte: limites.prevInicio,
        lt: limites.prevFin,
      },
    },
    select: {
      total: true,
      estado: true,
    },
  });

  const totalPrevio = ordenesPrevias.length;
  const revenuePrevioCentavos = ordenesPrevias
    .filter((o) => esValidaParaRevenue(o.estado))
    .reduce((acc, o) => acc + o.total, 0);
  const revenuePrevio = centavosAPesos(revenuePrevioCentavos);

  return NextResponse.json([
    {
      total,
      tendencia: calcularTendencia(total, totalPrevio),
      revenue,
      tendenciaRevenue: calcularTendencia(revenue, revenuePrevio),
    },
  ]);
});
