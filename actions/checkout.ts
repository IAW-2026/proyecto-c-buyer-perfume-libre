"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { EstadoOrden } from "@/lib/generated/prisma/client";
import { EstadosOrden } from "@/schema/perfume.schema";
import { prisma } from "@/lib/prisma";
import {
  obtenerCotizacionesEnvio,
  obtenerSnapshotsProductos,
} from "@/lib/api";
import { requireAdmin, requireUser } from "@/lib/auth/guards";
import { createAuthAction } from "@/lib/errors/safe-action";
import {
  NotFoundError,
  ConflictError,
  ValidationError,
} from "@/lib/errors/domain-errors";
import { asegurarUsuario } from "@/lib/services/usuario";

/**
 * Server Action autenticada para iniciar la compra desde el panel de checkout.
 * Valida dirección, pertenencia, productos y métodos de envío.
 * Crea atómicamente la OrdenCompra con snapshots descriptivos y redirige a confirmación.
 */
export const iniciarProcesamientoCompra = createAuthAction({
  schema: z.object({
    direccionId: z.string().min(1, "ID de dirección requerido"),
    datosEnvio: z.object({
      operador: z.string().min(1, "Operador de envío requerido"),
      tipo_servicio: z.string().min(1, "Tipo de servicio requerido"),
      precio: z.number().min(0, "El precio de envío no puede ser negativo").optional(),
      demora_dias: z.number().int().optional(),
    }),
    productosIds: z
      .array(z.string().min(1))
      .min(1, "No hay productos seleccionados para comprar"),
    esCompraDirecta: z.boolean().default(false),
    cantidadDirecta: z
      .number()
      .int()
      .min(1, "La cantidad mínima es 1")
      .max(10, "La cantidad máxima por compra directa es 10")
      .optional()
      .default(1),
  }),
  handler: async (
    { direccionId, datosEnvio, productosIds, esCompraDirecta, cantidadDirecta },
    { userId },
  ) => {
    await asegurarUsuario(userId);

    // Validar que la dirección exista, esté activa y pertenezca al usuario autenticado (control IDOR)
    const direccion = await prisma.direccion.findFirst({
      where: { id: direccionId, usuarioId: userId, deletedAt: null },
    });
    if (!direccion) {
      throw new NotFoundError("Dirección", direccionId);
    }

    let itemsAProcesar: { productoId: string; cantidad: number }[] = [];

    if (esCompraDirecta) {
      itemsAProcesar = [
        { productoId: productosIds[0], cantidad: cantidadDirecta },
      ];
    } else {
      const itemsCarrito = await prisma.carrito.findMany({
        where: {
          usuarioId: userId,
          productoId: { in: productosIds },
        },
      });

      if (itemsCarrito.length === 0) {
        throw new ConflictError(
          "Los productos seleccionados ya no se encuentran en el carrito",
        );
      }

      itemsAProcesar = itemsCarrito.map((item) => ({
        productoId: item.productoId,
        cantidad: item.cantidad,
      }));
    }

    // Revalidar productos y capturar snapshots atómicos con Seller API o mock
    const idsProductos = itemsAProcesar.map((item) => item.productoId);
    const mapaSnapshots = await obtenerSnapshotsProductos(idsProductos);

    for (const item of itemsAProcesar) {
      const snapshot = mapaSnapshots.get(item.productoId);
      if (
        !snapshot ||
        typeof snapshot.precioCentavos !== "number" ||
        snapshot.precioCentavos <= 0
      ) {
        throw new ConflictError(
          `El producto con ID "${item.productoId}" no tiene un precio válido disponible. Operación cancelada para proteger la integridad de la orden.`,
        );
      }
    }

    // Regla de negocio: un único vendedor por orden
    const vendedoresClerk = new Set(
      itemsAProcesar
        .map((item) => mapaSnapshots.get(item.productoId)?.vendedorClerkId)
        .filter((v): v is string => Boolean(v)),
    );
    const vendedoresNombre = new Set(
      itemsAProcesar
        .map((item) => mapaSnapshots.get(item.productoId)?.vendedor?.trim())
        .filter((v): v is string => Boolean(v)),
    );

    if (vendedoresClerk.size > 1 || vendedoresNombre.size > 1) {
      throw new ConflictError(
        "Solo podés comprar productos de un único vendedor por orden",
      );
    }

    // Recalcular costo y método de envío exclusivamente en el servidor
    const opcionesEnvioDisponibles = await obtenerCotizacionesEnvio(
      direccion.codigoPostal,
      direccion.calle,
    );
    const opcionEnvioValida = opcionesEnvioDisponibles.find(
      (opcion) =>
        opcion.operador === datosEnvio.operador &&
        opcion.tipo_servicio === datosEnvio.tipo_servicio,
    );

    if (
      !opcionEnvioValida ||
      typeof opcionEnvioValida.precio !== "number" ||
      !Number.isFinite(opcionEnvioValida.precio) ||
      opcionEnvioValida.precio < 0
    ) {
      throw new ValidationError(
        "El método de envío seleccionado no es válido para la dirección de entrega",
      );
    }

    const totalProductos = itemsAProcesar.reduce((acc, item) => {
      const snapshot = mapaSnapshots.get(item.productoId)!;
      return acc + snapshot.precioCentavos * item.cantidad;
    }, 0);

    const costoEnvioCentavos = Math.round(opcionEnvioValida.precio * 100);
    const total = totalProductos + costoEnvioCentavos;

    // Derivar vendedorId directamente del snapshot validado
    const primerItemSnapshot = mapaSnapshots.get(itemsAProcesar[0].productoId);
    const vendedorId =
      primerItemSnapshot?.vendedorClerkId || "user_3EXlfKfNj061hH7lOCEhs7Wg7qy";

    // Transacción atómica: Creación de orden con snapshots y vaciado del carrito
    const nuevaOrden = await prisma.$transaction(async (tx) => {
      if (!esCompraDirecta) {
        const itemsEnCarrito = await tx.carrito.findMany({
          where: {
            usuarioId: userId,
            productoId: { in: productosIds },
          },
        });

        if (itemsEnCarrito.length === 0) {
          throw new ConflictError(
            "Los productos seleccionados ya no se encuentran en el carrito",
          );
        }
      }

      const orden = await tx.ordenCompra.create({
        data: {
          usuarioId: userId,
          estado: EstadosOrden.enum.PENDIENTE,
          costoEnvio: costoEnvioCentavos,
          vendedorId: vendedorId,
          operadorEnvio: opcionEnvioValida.operador,
          servicioEnvio: opcionEnvioValida.tipo_servicio,
          demoraDias: opcionEnvioValida.demora_dias ?? 3,
          direccionId: direccionId,
          total: total,
          items: {
            create: itemsAProcesar.map((item) => {
              const snapshot = mapaSnapshots.get(item.productoId)!;
              return {
                productoId: item.productoId,
                nombre: snapshot.nombre,
                marca: snapshot.marca,
                imagenUrl: snapshot.imagenUrl,
                vendedor: snapshot.vendedor,
                precio: snapshot.precioCentavos,
                cantidad: item.cantidad,
              };
            }),
          },
        },
      });

      if (!esCompraDirecta) {
        await tx.carrito.deleteMany({
          where: {
            usuarioId: userId,
            productoId: { in: productosIds },
          },
        });
      }

      return orden;
    });

    // Control de flujo oficial: rethrowIfNavigationError preservará este redirect intacto
    redirect(`/checkout/confirmacion?ordenId=${nuevaOrden.id}`);
  },
});

export async function obtenerOrdenDeUsuario(
  idOrden: string,
  estado: EstadoOrden | EstadoOrden[],
) {
  const userId = await requireUser();

  const orden = await prisma.ordenCompra.findFirst({
    where: {
      id: idOrden,
      usuarioId: userId,
      estado: Array.isArray(estado) ? { in: estado } : estado,
    },
    include: {
      items: true,
    },
  });

  if (!orden) {
    throw new NotFoundError("Orden", idOrden);
  }

  return orden;
}

export async function vaciarCarrito(usuarioId: string) {
  const currentUserId = await requireUser();
  if (usuarioId !== currentUserId) {
    await requireAdmin();
  }

  await prisma.carrito.deleteMany({
    where: { usuarioId },
  });
}
