import { validateApiKey } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!validateApiKey(req)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const usuario = await prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        deletedAt: true,
        _count: {
          select: {
            compras: true,
            direcciones: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!usuario || usuario.deletedAt) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      comprasTotales: usuario._count.compras,
      direcciones: usuario._count.direcciones,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
