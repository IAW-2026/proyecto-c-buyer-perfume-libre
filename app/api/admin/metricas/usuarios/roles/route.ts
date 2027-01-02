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

  const compradoresPorKey = new Map<string, Set<string>>();
  const vendedoresPorKey = new Map<string, Set<string>>();

  for (const b of buckets) {
    compradoresPorKey.set(b.key, new Set());
    vendedoresPorKey.set(b.key, new Set());
  }

  for (const o of ordenesActuales) {
    const key = obtenerKey(o.createdAt);
    compradoresPorKey.get(key)?.add(o.usuarioId);
    if (o.vendedorId) {
      vendedoresPorKey.get(key)?.add(o.vendedorId);
    }
  }

  const respuesta = buckets.map((b) => ({
    fecha: b.label,
    compradores: compradoresPorKey.get(b.key)?.size ?? 0,
    vendedores: vendedoresPorKey.get(b.key)?.size ?? 0,
  }));

  return NextResponse.json(respuesta);
});
