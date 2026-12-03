import { actualizarEstadoEnvio } from "@/lib/services/ordenes";
import { validateApiKey } from "@/lib/api";
import { NotFoundError } from "@/lib/errors";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { tracking_id, estado, fecha } = body;

    if (!validateApiKey(req)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    if (!tracking_id || !estado) {
      return NextResponse.json(
        { error: "Faltan datos obligatorios" },
        { status: 400 },
      );
    }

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
