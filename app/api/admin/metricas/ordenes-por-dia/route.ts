import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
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

  const { ordenesActuales } = await obtenerResumenOrdenesPorRango(rango);

  const { buckets, obtenerKey } = crearAgrupadorTemporal(
    rango,
    ordenesActuales.map((o) => o.createdAt),
  );

  const conteoPorKey = new Map<string, number>();
  for (const b of buckets) {
    conteoPorKey.set(b.key, 0);
  }

  for (const o of ordenesActuales) {
    const key = obtenerKey(o.createdAt);
    if (conteoPorKey.has(key)) {
      conteoPorKey.set(key, conteoPorKey.get(key)! + 1);
    }
  }

  const respuesta = buckets.map((b) => ({
    fecha: b.label,
    ordenes: conteoPorKey.get(b.key) ?? 0,
  }));

  return NextResponse.json(respuesta);
});
