import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { centavosAPesos } from "@/lib/money";
import {
  crearAgrupadorTemporal,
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

  const { ordenesActuales, esValidaParaRevenue } =
    await obtenerResumenOrdenesPorRango(rango);

  const ordenesValidas = ordenesActuales.filter((o) =>
    esValidaParaRevenue(o.estado),
  );

  const { buckets, obtenerKey } = crearAgrupadorTemporal(
    rango,
    ordenesValidas.map((o) => o.createdAt),
  );

  const acumuladoPorKey = new Map<string, number>();
  for (const b of buckets) {
    acumuladoPorKey.set(b.key, 0);
  }

  for (const o of ordenesValidas) {
    const key = obtenerKey(o.createdAt);
    if (acumuladoPorKey.has(key)) {
      acumuladoPorKey.set(key, acumuladoPorKey.get(key)! + o.total);
    }
  }

  const respuesta = buckets.map((b) => ({
    fecha: b.label,
    revenue: Number(centavosAPesos(acumuladoPorKey.get(b.key) ?? 0).toFixed(2)),
  }));

  return NextResponse.json(respuesta);
});
