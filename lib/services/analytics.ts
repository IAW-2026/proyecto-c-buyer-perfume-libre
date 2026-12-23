import { clerkClient } from "@clerk/nextjs/server";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { ValidationError } from "@/lib/errors";
import { centavosAPesos } from "@/lib/money";

export type RangoAnalytics = "7d" | "30d" | "mes_actual" | "all";

const RANGOS_VALIDOS = new Set<RangoAnalytics>([
  "7d",
  "30d",
  "mes_actual",
  "all",
]);

const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = [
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

export function parsearRango(raw: string | null): RangoAnalytics {
  if (!raw || raw.trim() === "") return "30d";
  const valor = raw.trim() as RangoAnalytics;
  if (!RANGOS_VALIDOS.has(valor)) {
    throw new ValidationError(
      'Rango inválido. Valores válidos: "7d", "30d", "mes_actual", "all"',
    );
  }
  return valor;
}

export interface LimitesRango {
  rango: RangoAnalytics;
  inicio: Date | null;
  fin: Date;
  prevInicio: Date | null;
  prevFin: Date | null;
}

export function calcularLimitesRango(
  rango: RangoAnalytics,
  ahora: Date = new Date(),
): LimitesRango {
  const fin = new Date(ahora);

  if (rango === "all") {
    return { rango, inicio: null, fin, prevInicio: null, prevFin: null };
  }

  if (rango === "7d") {
    const inicio = new Date(ahora);
    inicio.setDate(inicio.getDate() - 6);
    inicio.setHours(0, 0, 0, 0);

    const prevFin = new Date(inicio);
    const prevInicio = new Date(inicio);
    prevInicio.setDate(prevInicio.getDate() - 7);

    return { rango, inicio, fin, prevInicio, prevFin };
  }

  if (rango === "mes_actual") {
    const inicio = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      1,
      0,
      0,
      0,
      0,
    );
    const duracionMs = Math.max(1, fin.getTime() - inicio.getTime());
    const prevFin = new Date(inicio);
    const prevInicio = new Date(inicio.getTime() - duracionMs);

    return { rango, inicio, fin, prevInicio, prevFin };
  }

  // "30d"
  const inicio = new Date(ahora);
  inicio.setDate(inicio.getDate() - 29);
  inicio.setHours(0, 0, 0, 0);

  const prevFin = new Date(inicio);
  const prevInicio = new Date(inicio);
  prevInicio.setDate(prevInicio.getDate() - 30);

  return { rango, inicio, fin, prevInicio, prevFin };
}

export function calcularTendencia(actual: number, anterior: number): number {
  if (anterior === 0) {
    return actual > 0 ? 100 : 0;
  }
  return Number((((actual - anterior) / anterior) * 100).toFixed(1));
}

export interface BucketSerie {
  key: string;
  label: string;
}

/**
 * Construye los buckets ordenados cronológicamente y una función para asignar
 * una fecha al bucket correspondiente según el rango.
 */
export function crearAgrupadorTemporal(
  rango: RangoAnalytics,
  fechasOrdenes: Date[],
  ahora: Date = new Date(),
): {
  buckets: BucketSerie[];
  obtenerKey: (fecha: Date) => string;
} {
  if (rango === "7d") {
    const buckets: BucketSerie[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(ahora);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      buckets.push({ key, label: DIAS_SEMANA[d.getDay()] });
    }
    return {
      buckets,
      obtenerKey: (f: Date) =>
        `${f.getFullYear()}-${f.getMonth()}-${f.getDate()}`,
    };
  }

  if (rango === "30d") {
    const inicio = new Date(ahora);
    inicio.setDate(inicio.getDate() - 29);
    inicio.setHours(0, 0, 0, 0);

    const bloques = [
      { key: "b0", min: 0, max: 6 },
      { key: "b1", min: 7, max: 13 },
      { key: "b2", min: 14, max: 20 },
      { key: "b3", min: 21, max: 29 },
    ];

    const pad = (n: number) => String(n).padStart(2, "0");
    const buckets: BucketSerie[] = bloques.map((b) => {
      const dStart = new Date(inicio);
      dStart.setDate(dStart.getDate() + b.min);
      const dEnd = new Date(inicio);
      dEnd.setDate(dEnd.getDate() + b.max);
      return {
        key: b.key,
        label: `${pad(dStart.getDate())}/${pad(dStart.getMonth() + 1)}-${pad(dEnd.getDate())}/${pad(dEnd.getMonth() + 1)}`,
      };
    });

    return {
      buckets,
      obtenerKey: (f: Date) => {
        const diffDias = Math.floor(
          (f.getTime() - inicio.getTime()) / (24 * 60 * 60 * 1000),
        );
        const idx = Math.min(3, Math.max(0, Math.floor(diffDias / 7)));
        return bloques[idx].key;
      },
    };
  }

  if (rango === "mes_actual") {
    const totalSemanas = Math.ceil(ahora.getDate() / 7);
    const buckets: BucketSerie[] = Array.from(
      { length: Math.max(1, totalSemanas) },
      (_, i) => ({
        key: `w${i + 1}`,
        label: `Semana ${i + 1}`,
      }),
    );

    return {
      buckets,
      obtenerKey: (f: Date) => {
        const semana = Math.min(
          buckets.length,
          Math.max(1, Math.ceil(f.getDate() / 7)),
        );
        return `w${semana}`;
      },
    };
  }

  // "all": agrupado por mes (ordenado cronológicamente)
  const clavesUnicas = new Map<string, { year: number; month: number }>();
  for (const f of fechasOrdenes) {
    const key = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}`;
    if (!clavesUnicas.has(key)) {
      clavesUnicas.set(key, { year: f.getFullYear(), month: f.getMonth() });
    }
  }

  const ordenadas = Array.from(clavesUnicas.entries()).sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  const buckets: BucketSerie[] = ordenadas.map(([key, info]) => ({
    key,
    label: MESES[info.month],
  }));

  return {
    buckets,
    obtenerKey: (f: Date) =>
      `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}`,
  };
}

export async function obtenerMapaUsuariosClerk(
  userIds: string[],
): Promise<Map<string, { nombre: string; email: string }>> {
  const mapa = new Map<string, { nombre: string; email: string }>();
  const idsUnicos = Array.from(new Set(userIds.filter(Boolean)));

  if (idsUnicos.length === 0) return mapa;

  try {
    const client = await clerkClient();
    const res = await client.users.getUserList({
      userId: idsUnicos,
      limit: Math.min(idsUnicos.length, 100),
    });

    for (const u of res.data) {
      const nombreCompleto = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();
      const email = u.emailAddresses[0]?.emailAddress ?? "";
      mapa.set(u.id, {
        nombre: nombreCompleto || email || u.id,
        email,
      });
    }
  } catch (err) {
    console.warn("[analytics] No se pudieron consultar usuarios en Clerk:", err);
  }

  return mapa;
}

export async function obtenerResumenOrdenesPorRango(rango: RangoAnalytics) {
  const limites = calcularLimitesRango(rango);

  const whereActual = limites.inicio
    ? { createdAt: { gte: limites.inicio, lte: limites.fin } }
    : {};

  const ordenesActuales = await prisma.ordenCompra.findMany({
    where: whereActual,
    select: {
      id: true,
      usuarioId: true,
      vendedorId: true,
      total: true,
      estado: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const esValidaParaRevenue = (estado: EstadoOrden) =>
    estado !== EstadoOrden.CANCELADO && estado !== EstadoOrden.PENDIENTE;

  const total = ordenesActuales.length;
  const revenueCentavos = ordenesActuales
    .filter((o) => esValidaParaRevenue(o.estado))
    .reduce((acc, o) => acc + o.total, 0);

  return {
    limites,
    ordenesActuales,
    total,
    revenue: Number(centavosAPesos(revenueCentavos).toFixed(2)),
    esValidaParaRevenue,
  };
}
