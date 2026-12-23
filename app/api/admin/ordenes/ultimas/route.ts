import { validateApiKey } from "@/lib/api";
import {
  withApiHandler,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { centavosAPesos } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  calcularLimitesRango,
  obtenerMapaUsuariosClerk,
  parsearRango,
} from "@/lib/services/analytics";
import { NextResponse } from "next/server";

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const rango = parsearRango(searchParams.get("rango"));

  const limitParam = searchParams.get("limit");
  let take: number | undefined = 10;

  if (limitParam !== null && limitParam.trim() !== "") {
    const parsed = Number(limitParam);
    if (!Number.isInteger(parsed) || (parsed !== -1 && parsed < 1)) {
      throw new ValidationError(
        "limit inválido. Debe ser un entero positivo o -1 para sin límite",
      );
    }
    take = parsed === -1 ? undefined : parsed;
  }

  const limites = calcularLimitesRango(rango);
  const where = limites.inicio
    ? { createdAt: { gte: limites.inicio, lte: limites.fin } }
    : {};

  const ordenes = await prisma.ordenCompra.findMany({
    where,
    take,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      usuarioId: true,
      total: true,
      estado: true,
      createdAt: true,
    },
  });

  const mapaUsuarios = await obtenerMapaUsuariosClerk(
    ordenes.map((o) => o.usuarioId),
  );

  const respuesta = ordenes.map((o) => {
    const infoUsuario = mapaUsuarios.get(o.usuarioId);
    return {
      id: o.id,
      cliente: infoUsuario?.nombre || o.usuarioId,
      fecha: o.createdAt.toISOString().split("T")[0],
      monto: Number(centavosAPesos(o.total).toFixed(2)),
      estado: o.estado,
    };
  });

  return NextResponse.json(respuesta);
});
