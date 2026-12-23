import { obtenerAccessTokenVendedor, validateApiKey } from "@/lib/api";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { MercadoPagoConfig, PaymentRefund } from "mercadopago";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!validateApiKey(req)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const orden = await prisma.ordenCompra.findUnique({
      where: { id },
    });

    if (!orden) {
      return NextResponse.json(
        { error: "Orden no encontrada" },
        { status: 404 },
      );
    }

    if (orden.estado === EstadoOrden.CANCELADO) {
      return NextResponse.json(
        { error: "La orden ya fue cancelada o reembolsada" },
        { status: 400 },
      );
    }

    if (orden.estado === EstadoOrden.PENDIENTE || !orden.pagoId) {
      return NextResponse.json(
        { error: "La orden no tiene un pago aprobado para reembolsar" },
        { status: 400 },
      );
    }

    if (process.env.USE_REAL_API === "true" && /^\d+$/.test(orden.pagoId)) {
      const accessToken =
        (await obtenerAccessTokenVendedor(orden.vendedorId).catch(() => null)) ||
        process.env.MP_ACCESS_TOKEN;

      if (accessToken) {
        const client = new MercadoPagoConfig({ accessToken });
        const paymentRefund = new PaymentRefund(client);
        await paymentRefund.total({ payment_id: orden.pagoId });
      }
    }

    await prisma.ordenCompra.update({
      where: { id: orden.id },
      data: { estado: EstadoOrden.CANCELADO },
    });

    return NextResponse.json({
      status: "success",
      mensaje: "Orden reembolsada correctamente",
    });
  } catch (error) {
    console.error(`[admin/reembolsar] Error al reembolsar orden ${id}:`, error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}
