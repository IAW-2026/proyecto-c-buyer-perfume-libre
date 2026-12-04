import { actualizarEstadoEnvio } from "@/lib/services/ordenes";
import { validateApiKey } from "@/lib/api";
import { NotFoundError } from "@/lib/errors";
import { EstadosOrden } from "@/schema/perfume.schema";
import { NextResponse } from "next/server";
import { z } from "zod";

const notificacionSchema = z.object({
  tracking_id: z.string().trim().min(1, "El tracking_id es obligatorio"),
  estado: EstadosOrden,
  fecha: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    if (!validateApiKey(req)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Cuerpo de solicitud JSON inválido" },
        { status: 400 },
      );
    }

    const validacion = notificacionSchema.safeParse(body);
    if (!validacion.success) {
      return NextResponse.json(
        {
          error: "Datos de notificación inválidos",
          detalles: validacion.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { tracking_id, estado, fecha } = validacion.data;
    await actualizarEstadoEnvio(tracking_id, estado, fecha);

    return NextResponse.json(
      { success: true, mensaje: "Estado actualizado" },
      { status: 200 },
    );
  } catch (error: unknown) {
    if (
      error instanceof NotFoundError ||
      (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code: string }).code === "NOT_FOUND")
    ) {
      return NextResponse.json(
        { error: "No se encontró ninguna orden con ese tracking_id" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
