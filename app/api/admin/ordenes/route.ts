import { validateApiKey } from "@/lib/api";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  withApiHandler,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { EstadosOrden } from "@/schema/perfume.schema";
import { NextResponse } from "next/server";

export const GET = withApiHandler(async (req: Request) => {
  if (!validateApiKey(req)) {
    throw new UnauthorizedError("No autorizado");
  }

  const { searchParams } = new URL(req.url);
  const pageRaw = Number(searchParams.get("page")) || 1;
  const currentPage = Math.max(1, Math.floor(pageRaw));
  const limitRaw = Number(searchParams.get("limit")) || 10;
  const limit = Math.min(Math.max(1, Math.floor(limitRaw)), 100);
  const skip = (currentPage - 1) * limit;

  const q = searchParams.get("q")?.trim();
  const estadoPago = searchParams.get("estadoPago")?.trim().toUpperCase();
  const estadoEnvio = searchParams.get("estadoEnvio")?.trim().toUpperCase();

  const where: Prisma.OrdenCompraWhereInput = {};

  if (q) {
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { usuarioId: { contains: q, mode: "insensitive" } },
      { vendedorId: { contains: q, mode: "insensitive" } },
    ];
  }

  if (estadoPago) {
    if (estadoPago === "PAGADO") {
      where.pagoId = { not: null };
    } else if (estadoPago === "PENDIENTE") {
      where.pagoId = null;
    } else {
      throw new ValidationError(
        "estadoPago inválido. Valores permitidos: PAGADO, PENDIENTE",
      );
    }
  }

  if (estadoEnvio) {
    const parsedEstado = EstadosOrden.safeParse(estadoEnvio);
    if (!parsedEstado.success) {
      throw new ValidationError(
        "estadoEnvio inválido. Valores permitidos: PENDIENTE, PAGADO, PREPARANDO, EN_TRANSITO, ENTREGADO, CANCELADO",
      );
    }
    where.estado = parsedEstado.data;
  }

  const [ordenes, totalCount] = await Promise.all([
    prisma.ordenCompra.findMany({
      where,
      take: limit,
      skip,
      orderBy: { createdAt: "desc" },
    }),
    prisma.ordenCompra.count({ where }),
  ]);

  const resultado = ordenes.map((orden) => ({
    id: orden.id,
    compradorId: orden.usuarioId,
    vendedorId: orden.vendedorId,
    fecha: orden.createdAt.toISOString(),
    total: orden.total,
    estadoPago: orden.pagoId ? "PAGADO" : "PENDIENTE",
    estadoEnvio: orden.estado,
  }));

  const totalPages = Math.ceil(totalCount / limit);

  return NextResponse.json({
    ordenes: resultado,
    totalCount,
    totalPages,
    currentPage,
  });
});
