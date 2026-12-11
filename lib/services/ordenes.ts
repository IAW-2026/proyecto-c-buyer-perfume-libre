import { EstadoOrden } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { generarOrdenEnvio } from "@/lib/api";
import { NotFoundError } from "@/lib/errors/domain-errors";

export type ResultadoVerificacionOrdenPago =
  | {
      success: true;
      orden: {
        id: string;
        usuarioId: string;
        vendedorId: string;
        total: number;
        estado: EstadoOrden;
        pagoId?: string | null;
      };
    }
  | {
      success: false;
      status: 401 | 403 | 404 | 400 | 409;
      error: string;
      orden?: {
        id: string;
        usuarioId: string;
        vendedorId: string;
        total: number;
        estado: EstadoOrden;
        pagoId?: string | null;
      };
    };

async function obtenerOrdenParaEnvio(idOrden: string) {
  const orden = await prisma.ordenCompra.findUnique({
    where: { id: idOrden },
    include: {
      items: true,
    },
  });

  if (!orden) {
    throw new NotFoundError("Orden", idOrden);
  }

  const direccion = await prisma.direccion.findUnique({
    where: { id: orden.direccionId },
  });

  return { ...orden, direccion };
}

/**
 * Verifica existencia, pertenencia y estado habilitado para iniciar/procesar el pago
 * desde los Route Handlers de Mercado Pago.
 */
export async function verificarOrdenParaPago(
  idOrden: string,
  usuarioId: string,
): Promise<ResultadoVerificacionOrdenPago> {
  if (!usuarioId) {
    return { success: false, status: 401, error: "No autorizado" };
  }

  const orden = await prisma.ordenCompra.findUnique({
    where: { id: idOrden },
    select: {
      id: true,
      usuarioId: true,
      vendedorId: true,
      total: true,
      estado: true,
      pagoId: true,
    },
  });

  if (!orden) {
    return { success: false, status: 404, error: "Orden no encontrada" };
  }

  if (orden.usuarioId !== usuarioId) {
    return {
      success: false,
      status: 403,
      error: "No tienes permiso para operar sobre esta orden",
    };
  }

  if (orden.estado === EstadoOrden.PAGADO) {
    return {
      success: false,
      status: 409,
      error: "La orden ya ha sido pagada previamente",
      orden,
    };
  }

  if (
    orden.estado !== EstadoOrden.PENDIENTE &&
    orden.estado !== EstadoOrden.CANCELADO
  ) {
    return {
      success: false,
      status: 400,
      error: "Solo se pueden pagar órdenes en estado pendiente o cancelado",
      orden,
    };
  }

  return { success: true, orden };
}

/**
 * Marca una orden como PAGADO de manera idempotente y genera la orden de envío.
 * Uso exclusivo desde Route Handlers / Webhooks verificados.
 */
export async function aprobarOrden(
  idOrden: string,
  idPago: string,
): Promise<{
  success: boolean;
  yaProcesada?: boolean;
  envioId?: string | null;
  error?: string;
}> {
  const idPagoStr = String(idPago);

  const ordenConEstePago = await prisma.ordenCompra.findUnique({
    where: { pagoId: idPagoStr },
    select: { id: true, estado: true, envioId: true },
  });

  if (ordenConEstePago && ordenConEstePago.id !== idOrden) {
    console.error(
      `[aprobarOrden] Conflicto de pago: idPago ${idPagoStr} ya está asociado a la orden ${ordenConEstePago.id}`,
    );
    return {
      success: false,
      error: `El pago ${idPagoStr} ya fue procesado para otra orden`,
    };
  }

  const ordenActual = await prisma.ordenCompra.findUnique({
    where: { id: idOrden },
    select: { id: true, estado: true, pagoId: true, envioId: true },
  });

  if (!ordenActual) {
    throw new NotFoundError("Orden", idOrden);
  }

  if (ordenActual.estado === EstadoOrden.PAGADO) {
    if (ordenActual.envioId) {
      console.log(
        `[aprobarOrden] Orden ${idOrden} ya está PAGADA y con envío (${ordenActual.envioId}). Operación idempotente.`,
      );
      return { success: true, yaProcesada: true, envioId: ordenActual.envioId };
    }

    console.log(
      `[aprobarOrden] Orden ${idOrden} está PAGADA pero pendiente de envío. Generando envío...`,
    );
    const orden = await obtenerOrdenParaEnvio(idOrden);
    const calle = orden.direccion?.calle || "";

    const id_envio = await generarOrdenEnvio(
      idOrden,
      orden.usuarioId,
      calle,
      orden.items,
      {
        operador: orden.operadorEnvio,
        precio: orden.costoEnvio / 100,
        tipo_servicio: orden.servicioEnvio,
        demora_dias: orden.demoraDias,
      },
    );

    await prisma.ordenCompra.update({
      where: { id: idOrden },
      data: { envioId: id_envio },
    });

    return { success: true, yaProcesada: false, envioId: id_envio };
  }

  const resultado = await prisma.ordenCompra.updateMany({
    where: {
      id: idOrden,
      estado: { in: [EstadoOrden.PENDIENTE, EstadoOrden.CANCELADO] },
    },
    data: {
      estado: EstadoOrden.PAGADO,
      pagoId: idPagoStr,
    },
  });

  if (resultado.count === 0) {
    const ordenRevisada = await prisma.ordenCompra.findUnique({
      where: { id: idOrden },
      select: { envioId: true, estado: true },
    });
    return {
      success: true,
      yaProcesada: true,
      envioId: ordenRevisada?.envioId ?? undefined,
    };
  }

  const orden = await obtenerOrdenParaEnvio(idOrden);
  const calle = orden.direccion?.calle || "";

  const id_envio = await generarOrdenEnvio(
    idOrden,
    orden.usuarioId,
    calle,
    orden.items,
    {
      operador: orden.operadorEnvio,
      precio: orden.costoEnvio / 100,
      tipo_servicio: orden.servicioEnvio,
      demora_dias: orden.demoraDias,
    },
  );

  await prisma.ordenCompra.update({
    where: { id: idOrden },
    data: {
      envioId: id_envio,
    },
  });

  return { success: true, yaProcesada: false, envioId: id_envio };
}

/**
 * Marca una orden como CANCELADO de manera idempotente ante pagos rechazados.
 * Uso exclusivo desde Route Handlers / Webhooks verificados.
 */
export async function rechazarOrden(
  idOrden: string,
  idPago: string,
): Promise<{ success: boolean; yaProcesada?: boolean; error?: string }> {
  const idPagoStr = String(idPago);

  const ordenConEstePago = await prisma.ordenCompra.findUnique({
    where: { pagoId: idPagoStr },
    select: { id: true, estado: true },
  });

  if (ordenConEstePago && ordenConEstePago.id !== idOrden) {
    console.error(
      `[rechazarOrden] Conflicto de pago: idPago ${idPagoStr} ya está asociado a la orden ${ordenConEstePago.id}`,
    );
    return {
      success: false,
      error: `El pago ${idPagoStr} ya fue procesado para otra orden`,
    };
  }

  const ordenActual = await prisma.ordenCompra.findUnique({
    where: { id: idOrden },
    select: { id: true, estado: true, pagoId: true },
  });

  if (!ordenActual) {
    throw new NotFoundError("Orden", idOrden);
  }

  if (ordenActual.estado === EstadoOrden.CANCELADO) {
    if (ordenActual.pagoId !== idPagoStr) {
      await prisma.ordenCompra.update({
        where: { id: idOrden },
        data: { pagoId: idPagoStr },
      });
    }
    return { success: true, yaProcesada: true };
  }

  if (ordenActual.estado === EstadoOrden.PAGADO) {
    console.warn(
      `[rechazarOrden] Se intentó rechazar la orden ${idOrden} que ya está PAGADA. Ignorando evento tardío.`,
    );
    return {
      success: false,
      error: "La orden ya ha sido pagada previamente y no puede ser cancelada",
    };
  }

  const resultado = await prisma.ordenCompra.updateMany({
    where: {
      id: idOrden,
      estado: { in: [EstadoOrden.PENDIENTE, EstadoOrden.CANCELADO] },
    },
    data: {
      estado: EstadoOrden.CANCELADO,
      pagoId: idPagoStr,
    },
  });

  if (resultado.count === 0) {
    return { success: true, yaProcesada: true };
  }

  return { success: true, yaProcesada: false };
}

/**
 * Actualiza el estado de una orden a partir del trackingId recibido por notificación de envío.
 */
export async function actualizarEstadoEnvio(
  trackingId: string,
  nuevoEstado: EstadoOrden,
  fecha?: string,
) {
  void fecha;
  try {
    await prisma.ordenCompra.update({
      where: { envioId: trackingId },
      data: { estado: nuevoEstado },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      throw new NotFoundError("Envío con trackingId", trackingId);
    }
    throw error;
  }
}

/**
 * Obtiene los ítems de una orden para ser consultados por Seller App vía API Key.
 */
export async function obtenerItemsOrdenParaSeller(ordenId: string) {
  const orden = await prisma.ordenCompra.findUnique({
    where: { id: ordenId },
    select: {
      usuarioId: true,
      items: {
        select: {
          productoId: true,
          cantidad: true,
        },
      },
    },
  });

  if (!orden) {
    throw new NotFoundError("Orden", ordenId);
  }

  return orden;
}

/**
 * Obtiene el estado de una orden validando estrictamente pertenencia al usuario.
 */
export async function obtenerEstadoOrdenDeUsuario(
  ordenId: string,
  usuarioId: string,
) {
  return await prisma.ordenCompra.findFirst({
    where: {
      id: ordenId,
      usuarioId,
    },
    select: {
      estado: true,
    },
  });
}

export async function obtenerResumenOrdenResultado(
  ordenId: string,
  usuarioId: string,
) {
  return await prisma.ordenCompra.findFirst({
    where: {
      id: ordenId,
      usuarioId,
    },
    select: {
      id: true,
      estado: true,
      total: true,
      costoEnvio: true,
      operadorEnvio: true,
      servicioEnvio: true,
      pagoId: true,
      items: {
        select: {
          id: true,
          productoId: true,
          nombre: true,
          marca: true,
          precio: true,
          cantidad: true,
        },
      },
    },
  });
}
