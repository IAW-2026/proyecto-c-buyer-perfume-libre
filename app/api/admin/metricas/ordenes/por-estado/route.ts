import { validateApiKey } from "@/lib/api";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { calcularLimitesRango, parsearRango } from "@/lib/services/analytics";
import { NextResponse } from "next/server";

const ORDEN_ESTADOS: EstadoOrden[] = [
  EstadoOrden.ENTREGADO,
  EstadoOrden.EN_TRANSITO,
  EstadoOrden.PREPARANDO,
  EstadoOrden.PAGADO,
  EstadoOrden.PENDIENTE,
  EstadoOrden.CANCELADO,
];

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const rango = parsearRango(searchParams.get("rango"));
  const limites = calcularLimitesRango(rango);

  const conteos = await prisma.ordenCompra.groupBy({
    by: ["estado"],
    where: limites.inicio
      ? { createdAt: { gte: limites.inicio, lte: limites.fin } }
      : undefined,
    _count: { id: true },
  });

  const mapa = new Map<EstadoOrden, number>();
  for (const item of conteos) {
    mapa.set(item.estado, item._count.id);
  }

  const respuesta = ORDEN_ESTADOS.map((estado) => ({
    estado,
    cantidad: mapa.get(estado) ?? 0,
  }));

  return NextResponse.json(respuesta);
});
