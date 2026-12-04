"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import { EstadoOrden, Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { EstadoOrdenType, EstadosOrden } from "@/schema/perfume.schema";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import { rethrowIfNavigationError } from "@/lib/errors/navigation-guard";

const EstadosOrdenInactivas: EstadoOrdenType[] = [
  EstadosOrden.enum.PENDIENTE,
  EstadosOrden.enum.CANCELADO,
];

// Simulación de comisión del 10%
const comision = 0.1;

export async function obtenerAdminPageData() {
  await requireAdmin();
  try {
    const [gananciaNeta, cantOrdenes, cantUsuarios, historialGrafico] =
      await Promise.all([
        calcularGanancias(),
        obtenerTotalOrdenes(),
        obtenerTotalUsuariosActivos(),
        obtenerGraficoVentas(),
      ]);

    return {
      ganancia: gananciaNeta,
      ordenes: cantOrdenes,
      usuarios: cantUsuarios,
      grafico: historialGrafico,
    };
  } catch (error) {
    rethrowIfNavigationError(error);
    console.error("Error en obtenerAdminPageData:", error);
    return null;
  }
}

async function calcularGanancias() {
  try {
    const totalGanancia = await prisma.ordenCompra.aggregate({
      where: {
        estado: {
          notIn: EstadosOrdenInactivas,
        },
      },
      _sum: { total: true },
    });

    const gananciaNeta = (totalGanancia._sum.total || 0) * comision;

    return gananciaNeta;
  } catch {
    throw new Error("No se pudo calcular las ganancias");
  }
}

async function obtenerTotalOrdenes() {
  try {
    const cantOrdenes = await prisma.ordenCompra.count({
      where: {
        estado: {
          notIn: EstadosOrdenInactivas,
        },
      },
    });
    return cantOrdenes;
  } catch {
    throw new Error("No se pudo calcular la cantidad de órdenes");
  }
}

async function obtenerTotalUsuariosActivos() {
  try {
    const cantUsuarios = await prisma.usuario.count({
      where: {
        compras: {
          some: {},
        },
      },
    });
    return cantUsuarios;
  } catch {
    throw new Error("No se pudo calcular la cantidad de usuarios activos");
  }
}

// x variable, por ahora no se utiliza, pero se deja para futuras mejoras
// donde se pueda elegir el rango de meses a mostrar en el gráfico
async function obtenerGraficoVentas(x: number = 6) {
  try {
    const meses = [
      "Ene",
      "Feb",
      "Mar",
      "Abr",
      "May",
      "Jun",
      "Jul",
      "Ago",
      "Sep",
      "Oct",
      "Nov",
      "Dic",
    ];

    const ahora = new Date();
    const fechaInicio = new Date(
      ahora.getFullYear(),
      ahora.getMonth() - (x - 1),
      1,
      0,
      0,
      0,
      0,
    );

    const ultimasOrdenes = await prisma.ordenCompra.findMany({
      where: {
        createdAt: { gte: fechaInicio },
        estado: { notIn: EstadosOrdenInactivas },
      },
      select: { createdAt: true, total: true },
    });

    const resultados = Array.from({ length: x }).map((_, i) => {
      const d = new Date(
        ahora.getFullYear(),
        ahora.getMonth() - (x - 1 - i),
        1,
      );
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        mes: meses[d.getMonth()],
        ventas: 0,
      };
    });

    const indicePorClave = new Map(resultados.map((r) => [r.key, r]));

    ultimasOrdenes.forEach((orden) => {
      const clave = `${orden.createdAt.getFullYear()}-${orden.createdAt.getMonth()}`;
      const puntoEncontrado = indicePorClave.get(clave);
      if (puntoEncontrado) {
        puntoEncontrado.ventas += orden.total * comision || 0;
      }
    });

    return resultados.map(({ mes, ventas }) => ({ mes, ventas }));
  } catch {
    throw new Error("No se pudo obtener los datos para el gráfico de ventas");
  }
}

interface FiltrosOrdenes {
  q?: string;
  estado?: string;
  limit?: number;
  offset?: number;
}

function construirWhereOrdenes(filtros?: {
  q?: string;
  estado?: string;
}): Prisma.OrdenCompraWhereInput {
  const whereClause: Prisma.OrdenCompraWhereInput = {};

  if (filtros?.q) {
    whereClause.id = {
      contains: filtros.q,
      mode: "insensitive",
    };
  }

  if (filtros?.estado) {
    const estadoNormalizado = filtros.estado.trim().toUpperCase();
    const parsedEstado = EstadosOrden.safeParse(estadoNormalizado);
    if (parsedEstado.success) {
      whereClause.estado = parsedEstado.data as EstadoOrden;
    }
  }

  return whereClause;
}

export async function obtenerOrdenes(filtros?: FiltrosOrdenes) {
  await requireAdmin();
  try {
    const whereClause = construirWhereOrdenes(filtros);

    const limit = Math.min(Math.max(1, filtros?.limit ?? 50), 100);
    const offset = Math.max(0, filtros?.offset ?? 0);

    const ordenes = await prisma.ordenCompra.findMany({
      where: whereClause,
      take: limit,
      skip: offset,
      orderBy: {
        createdAt: "desc",
      },
    });

    return ordenes;
  } catch (error) {
    console.error(error);
    throw new Error("No se pudieron obtener las órdenes");
  }
}

export async function obtenerOrdenesPaginadas(filtros?: {
  q?: string;
  estado?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdmin();
  try {
    const whereClause = construirWhereOrdenes(filtros);
    const limit = Math.min(Math.max(1, Math.floor(filtros?.limit ?? 10)), 100);
    const pageSolicitada = Math.max(1, Math.floor(filtros?.page ?? 1));

    const total = await prisma.ordenCompra.count({ where: whereClause });
    const totalPaginas = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(pageSolicitada, totalPaginas);
    const skip = (page - 1) * limit;

    const ordenes = await prisma.ordenCompra.findMany({
      where: whereClause,
      take: limit,
      skip,
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      ordenes,
      total,
      page,
      limit,
      totalPaginas,
    };
  } catch (error) {
    console.error(error);
    throw new Error("No se pudieron obtener las órdenes");
  }
}

export async function obtenerOrdenPorId(ordenId: string) {
  await requireAdmin();
  try {
    const orden = await prisma.ordenCompra.findUnique({
      where: { id: ordenId },
      include: {
        items: true,
      },
    });

    if (!orden) {
      return { orden: null, direccion: null };
    }

    const direccion = await prisma.direccion.findUnique({
      where: { id: orden?.direccionId },
      select: {
        localidad: true,
        provincia: true,
        codigoPostal: true,
        telefono: true,
      },
    });

    return { orden, direccion };
  } catch (error) {
    console.error(error);
    throw new Error("No se pudo obtener la orden");
  }
}

export async function obtenerDatosUsuario(usuarioId: string) {
  await requireAdmin();
  try {
    const client = await clerkClient();

    const usuarioClerk = await client.users.getUser(usuarioId);

    if (!usuarioClerk) {
      throw new Error(
        "El usuario no fue encontrado en los registros de autenticación.",
      );
    }

    const email = usuarioClerk.emailAddresses[0]?.emailAddress;
    const nombreCompleto =
      `${usuarioClerk.firstName ?? ""} ${usuarioClerk.lastName ?? ""}`.trim();

    return { email, nombreCompleto };
  } catch (error) {
    console.error("Error al obtener datos del usuario desde Clerk:", error);
    return { email: "Desconocido", nombreCompleto: "Usuario Desconocido" };
  }
}

const actualizarEstadoOrdenSchema = z.object({
  ordenId: z.string().trim().min(1, "ID de orden requerido"),
  nuevoEstado: z.nativeEnum(EstadoOrden, {
    message: "Estado de orden inválido",
  }),
});

/**
 * Actualiza manualmente el estado de una orden desde el panel de administración.
 * Herramienta operativa de soporte: permite transiciones arbitrarias entre estados válidos.
 */
export async function actualizarEstadoOrdenAdmin(
  ordenId: string,
  nuevoEstado: EstadoOrden,
) {
  await requireAdmin();

  const parsed = actualizarEstadoOrdenSchema.safeParse({
    ordenId,
    nuevoEstado,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Parámetros inválidos",
    };
  }

  try {
    await prisma.ordenCompra.update({
      where: { id: parsed.data.ordenId },
      data: { estado: parsed.data.nuevoEstado },
    });

    revalidatePath(`/admin/ordenes/${parsed.data.ordenId}`);
    revalidatePath("/admin/ordenes");
    revalidatePath("/compras");
    revalidatePath(`/compras/${parsed.data.ordenId}`);

    return { success: true, estado: parsed.data.nuevoEstado };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { success: false, error: "La orden no fue encontrada" };
    }
    console.error(error);
    return { success: false, error: "No se pudo actualizar el estado" };
  }
}

function mapearUsuarioClerk(user: {
  id: string;
  firstName: string | null;
  lastName: string | null;
  emailAddresses: { emailAddress: string }[];
  imageUrl: string;
  createdAt: number;
  banned: boolean;
}) {
  return {
    id: user.id,
    nombre:
      `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Sin nombre",
    email: user.emailAddresses[0]?.emailAddress || "Sin email",
    imagenUrl: user.imageUrl,
    fechaRegistro: user.createdAt,
    estaBaneado: user.banned,
  };
}

export async function obtenerUsuarios() {
  await requireAdmin();
  try {
    const client = await clerkClient();
    const response = await client.users.getUserList();

    return response.data.map(mapearUsuarioClerk);
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    return [];
  }
}

export async function obtenerUsuariosPaginados(opciones?: {
  page?: number;
  limit?: number;
}) {
  await requireAdmin();
  const limit = Math.min(Math.max(1, Math.floor(opciones?.limit ?? 10)), 100);
  const pageSolicitada = Math.max(1, Math.floor(opciones?.page ?? 1));

  try {
    const client = await clerkClient();
    let response = await client.users.getUserList({
      limit,
      offset: (pageSolicitada - 1) * limit,
      orderBy: "-created_at",
    });

    const total = response.totalCount ?? response.data.length;
    const totalPaginas = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(pageSolicitada, totalPaginas);

    if (page !== pageSolicitada && total > 0) {
      response = await client.users.getUserList({
        limit,
        offset: (page - 1) * limit,
        orderBy: "-created_at",
      });
    }

    return {
      usuarios: response.data.map(mapearUsuarioClerk),
      total,
      page,
      limit,
      totalPaginas,
    };
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    return {
      usuarios: [],
      total: 0,
      page: 1,
      limit,
      totalPaginas: 1,
    };
  }
}

export async function alternarEstadoUsuario(
  usuarioId: string,
  estaBaneado: boolean,
) {
  await requireAdmin();
  try {
    const client = await clerkClient();

    if (estaBaneado) {
      await client.users.unbanUser(usuarioId);
    } else {
      await client.users.banUser(usuarioId);
    }

    revalidatePath("/admin/usuarios");
    return { success: true };
  } catch (error) {
    console.error("Error al cambiar estado del usuario:", error);
    return {
      success: false,
      error: "No se pudo modificar el acceso del usuario.",
    };
  }
}
