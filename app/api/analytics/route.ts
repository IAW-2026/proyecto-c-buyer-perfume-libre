import { NextResponse } from "next/server";
import { EstadoOrden } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { validateApiKey } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { withApiHandler, UnauthorizedError } from "@/lib/errors";

const ESTADOS_ACTIVOS: EstadoOrden[] = [
  EstadoOrden.PAGADO,
  EstadoOrden.PREPARANDO,
  EstadoOrden.EN_TRANSITO,
  EstadoOrden.ENTREGADO,
];

export const GET = withApiHandler(async (request: Request) => {
  if (
    request.headers.has("x-api-key") ||
    request.headers.has("api-key") ||
    request.headers.has("api_key")
  ) {
    if (!process.env.BUYER_API_KEY || !validateApiKey(request)) {
      throw new UnauthorizedError("No autorizado");
    }
  } else {
    await requireAdmin();
  }

  const searchParams = new URL(request.url).searchParams;
  const daysParam = searchParams.get("days") ?? "90";
  const days = Number.parseInt(daysParam, 10);

  let dateFilter: { createdAt?: { gte: Date } } = {};
  if (Number.isFinite(days) && days > 0) {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - days);
    dateFilter = { createdAt: { gte: pastDate } };
  }

  const [totalUsers, orders, canceledOrdersCount] = await Promise.all([
    prisma.usuario.count({
      where: dateFilter,
    }),
    prisma.ordenCompra.findMany({
      where: {
        estado: {
          in: ESTADOS_ACTIVOS,
        },
        ...dateFilter,
      },
      select: {
        id: true,
        total: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    }),
    prisma.ordenCompra.count({
      where: {
        estado: EstadoOrden.CANCELADO,
        ...dateFilter,
      },
    }),
  ]);

  const revenueByDate: Record<string, number> = {};
  let totalRevenue = 0;

  for (const order of orders) {
    totalRevenue += order.total;
    const dateStr = order.createdAt.toISOString().split("T")[0];
    revenueByDate[dateStr] = (revenueByDate[dateStr] ?? 0) + order.total;
  }

  const chartData = Object.entries(revenueByDate).map(([date, revenue]) => ({
    date,
    revenue,
  }));

  return NextResponse.json({
    totalUsers,
    totalOrders: orders.length + canceledOrdersCount,
    completedOrders: orders.length,
    canceledOrders: canceledOrdersCount,
    totalRevenue,
    chartData,
  });
});
