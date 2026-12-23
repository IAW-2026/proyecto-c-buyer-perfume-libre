import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { centavosAPesos } from "@/lib/money";
import {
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

  const { ordenesActuales, total, esValidaParaRevenue } =
    await obtenerResumenOrdenesPorRango(rango);

  const ordenesPagadas = ordenesActuales.filter((o) =>
    esValidaParaRevenue(o.estado),
  );
  const ordenesCanceladas = ordenesActuales.filter(
    (o) => o.estado === EstadoOrden.CANCELADO,
  ).length;

  const sumaPagadasCentavos = ordenesPagadas.reduce(
    (acc, o) => acc + o.total,
    0,
  );
  const ticketPromedio =
    ordenesPagadas.length > 0
      ? Number(
          centavosAPesos(sumaPagadasCentavos / ordenesPagadas.length).toFixed(
            2,
          ),
        )
      : 0;

  const tasaConversion =
    total > 0
      ? Number(((ordenesPagadas.length / total) * 100).toFixed(1))
      : 0;

  return NextResponse.json([
    {
      ticketPromedio,
      tasaConversion,
      ordenesCanceladas,
    },
  ]);
});
