import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { obtenerDetallePerfume, obtenerHistorialEnvio } from "@/lib/api";
import { cn, formatearPrecio, generarUrl, obtenerLabelEstado } from "@/lib/utils";
import {
  COLOR_ESTADOS,
  EstadosOrden,
  ItemDeOrdenDetallado,
} from "@/schema/perfume.schema";
import { SeccionResenas } from "@/components/compras/SeccionResenas";
import { obtenerEstadoResenasOrden } from "@/actions/resenas";
import {
  obtenerCantidadDeProductosComprados,
  obtenerItemDeOrden,
} from "@/actions/compras";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detalle de Compra - Perfume Libre",
  description: "Detalle y seguimiento del pedido realizado",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ itemId?: string }>;
};

export default async function DetalleCompraPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { itemId } = await searchParams;

  if (!itemId) {
    notFound();
  }

  const orden = await obtenerItemOrden(id, itemId);

  if (!orden) {
    notFound();
  }

  const estadoResenas =
    orden.ordenCompra.estado === "ENTREGADO"
      ? await obtenerEstadoResenasOrden(
          orden.ordenCompraId,
          orden.productoId,
          orden.ordenCompra.vendedorId,
        )
      : null;

  return (
    <div className="w-full bg-background flex flex-col flex-1">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-5xl">
        <DetalleCompra orden={orden} estadoResenas={estadoResenas} />
      </div>
    </div>
  );
}

function DetalleCompra({
  orden,
  estadoResenas,
}: {
  orden: ItemDeOrdenDetallado;
  estadoResenas: Awaited<ReturnType<typeof obtenerEstadoResenasOrden>> | null;
}) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <Link href="/" className="hover:text-accent transition-colors">
            Inicio
          </Link>
          <span className="mx-2">/</span>
          <Link href="/compras" className="hover:text-accent transition-colors">
            Mis Compras
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">
            Orden #{orden.ordenCompraId.slice(0, 8)}
          </span>
        </nav>

        <Link
          href="/compras"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-[11px] uppercase tracking-[0.08em] font-bold text-muted-foreground hover:text-foreground transition-colors",
          )}
        >
          <ArrowLeft className="mr-2 h-3.5 w-3.5" />
          Volver al historial
        </Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/50 pb-6">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#85642f] dark:text-accent">
            Seguimiento de tu compra
          </span>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            <h1 className="font-serif text-[clamp(28px,4vw,36px)] font-normal text-foreground leading-[1.1] tracking-tight">
              Detalle del Pedido
            </h1>
            <Badge
              variant="secondary"
              className={cn(
                COLOR_ESTADOS[orden.ordenCompra.estado],
                "uppercase tracking-widest font-bold text-[10px] rounded-sm px-2.5 py-1 border-none shadow-none",
              )}
            >
              {obtenerLabelEstado(orden.ordenCompra.estado)}
            </Badge>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-widest font-medium text-muted-foreground">
            <p>
              Orden{" "}
              <span className="font-mono text-foreground font-semibold">
                #{orden.ordenCompraId.slice(0, 8)}
              </span>
            </p>
            <span className="text-border">·</span>
            <p>
              Artículo{" "}
              <span className="font-mono text-foreground font-semibold">
                #{orden.idItem.slice(0, 8)}
              </span>
            </p>
            <span className="text-border">·</span>
            <p>
              {format(orden.ordenCompra.createdAt, "d 'de' MMMM, yyyy", {
                locale: es,
              })}
            </p>
          </div>
        </div>
      </div>

      <PanelPrincipal orden={orden} estadoResenas={estadoResenas} />
    </div>
  );
}

function PanelPrincipal({
  orden,
  estadoResenas,
}: {
  orden: ItemDeOrdenDetallado;
  estadoResenas: Awaited<ReturnType<typeof obtenerEstadoResenasOrden>> | null;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <div className="lg:col-span-2 space-y-6">
        <CardSeguimiento orden={orden} />

        <ResumenProductoComprado orden={orden} />

        {orden.ordenCompra.estado === "ENTREGADO" && (
          <SeccionResenas
            productoId={orden.productoId}
            nombreProducto={orden.nombreProducto}
            vendedorId={orden.ordenCompra.vendedorId}
            vendedor={orden.vendedor}
            ordenId={orden.ordenCompraId}
            yaResenadoProducto={estadoResenas?.yaResenadoProducto}
            yaResenadoVendedor={estadoResenas?.yaResenadoVendedor}
            calificacionProducto={estadoResenas?.calificacionProducto}
            calificacionVendedor={estadoResenas?.calificacionVendedor}
          />
        )}
      </div>

      <ResumenPago orden={orden} />
    </div>
  );
}

function CardSeguimiento({ orden }: { orden: ItemDeOrdenDetallado }) {
  return (
    <Card className="overflow-hidden rounded-sm border-border/60 shadow-sm py-0 gap-0 bg-card">
      <CardHeader className="rounded-none bg-secondary/30 py-4 px-6 border-b border-border/60">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2.5 text-foreground">
            <Truck className="h-4 w-4 text-accent" />
            <CardTitle className="text-[11px] uppercase tracking-[0.12em] font-bold">
              Seguimiento del Envío
            </CardTitle>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest font-semibold text-muted-foreground bg-background px-2 py-0.5 rounded-sm border border-border/60">
            {orden.ordenCompra.envioId
              ? `TRK: ${orden.ordenCompra.envioId}`
              : "Envío pendiente"}
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="mb-6 flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-border/40">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
            Estado actual del envío
          </p>
          <Badge
            variant="secondary"
            className={cn(
              COLOR_ESTADOS[orden.ordenCompra.estado],
              "uppercase tracking-widest font-bold text-[10px] rounded-sm px-2.5 py-0.5 border-none shadow-none",
            )}
          >
            {obtenerLabelEstado(orden.ordenCompra.estado)}
          </Badge>
        </div>

        <HistorialEnvio historialEnvio={orden.historialEnvio} />
      </CardContent>
    </Card>
  );
}

function HistorialEnvio({
  historialEnvio,
}: {
  historialEnvio: { fecha: string; ubicacion: string }[];
}) {
  if (historialEnvio.length === 0) {
    return (
      <p className="text-[13px] font-light text-muted-foreground">
        Todavía no hay movimientos logísticos registrados para este pedido.
      </p>
    );
  }

  return (
    <div className="border-l border-border/80 ml-2 pl-7 space-y-6 relative">
      {historialEnvio.map((evento, idx) => (
        <div key={idx} className="relative">
          <span
            className={`absolute -left-8.25 top-1 h-2.5 w-2.5 rounded-full ring-4 ring-card ${
              idx === 0 ? "bg-accent" : "bg-border"
            }`}
          />
          <p
            className={`text-[14px] leading-snug ${
              idx === 0
                ? "font-semibold text-foreground"
                : "font-light text-muted-foreground"
            }`}
          >
            {evento.ubicacion}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1.5 uppercase tracking-wide">
            {evento.fecha}
          </p>
        </div>
      ))}
    </div>
  );
}

function ResumenProductoComprado({ orden }: { orden: ItemDeOrdenDetallado }) {
  const urlProducto = `/producto/${generarUrl(
    orden.nombreProducto,
    orden.productoId,
  )}`;

  return (
    <Card className="overflow-hidden rounded-sm border-border/60 shadow-sm py-0 gap-0 bg-card">
      <CardHeader className="rounded-none bg-secondary/30 py-4 px-6 border-b border-border/60">
        <div className="flex items-center gap-2.5 text-foreground">
          <Package className="h-4 w-4 text-accent" />
          <CardTitle className="text-[11px] uppercase tracking-[0.12em] font-bold">
            Detalle del Producto
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          <Link
            href={urlProducto}
            className="relative w-20 shrink-0 aspect-3/4 bg-secondary/60 rounded-sm border border-border/50 overflow-hidden block"
          >
            <Image
              src={orden.imagenUrl}
              alt={orden.nombreProducto}
              fill
              sizes="80px"
              className="object-cover mix-blend-multiply"
            />
          </Link>

          <div className="grow min-w-0 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#85642f] dark:text-accent">
              {orden.marca}
            </span>
            <h2 className="font-serif text-[20px] font-normal text-foreground leading-tight">
              <Link
                href={urlProducto}
                className="hover:text-accent transition-colors"
              >
                {orden.nombreProducto}
              </Link>
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Vendido por{" "}
              <span className="font-medium text-foreground">
                {orden.vendedor}
              </span>
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium text-foreground">
              <span>
                {orden.cantidad}{" "}
                {orden.cantidad > 1 ? "unidades" : "unidad"}
              </span>
              <span className="text-border">|</span>
              <span className="text-muted-foreground">
                {formatearPrecio(orden.precio)} c/u
              </span>
            </div>
          </div>

          <div className="sm:text-right shrink-0 pt-2 sm:pt-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Subtotal ítem
            </p>
            <p className="text-[18px] font-semibold tracking-tight tabular-nums text-foreground">
              {formatearPrecio(orden.precio * orden.cantidad)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ResumenPago({ orden }: { orden: ItemDeOrdenDetallado }) {
  return (
    <div className="space-y-4 lg:sticky lg:top-28">
      <Card className="overflow-hidden rounded-sm border-border/60 shadow-sm py-0 gap-0 bg-card">
        <CardHeader className="rounded-none bg-secondary/30 py-4 px-6 border-b border-border/60">
          <CardTitle className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground">
            Resumen de costos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="flex justify-between text-[13px] font-light text-muted-foreground">
            <span>
              {orden.ordenCompra.itemsComprados > 1
                ? `Productos (${orden.ordenCompra.itemsComprados})`
                : "Producto (1)"}
            </span>
            <span className="font-medium tabular-nums text-foreground">
              {formatearPrecio(
                orden.ordenCompra.total - orden.ordenCompra.costoEnvio,
              )}
            </span>
          </div>

          <div className="flex justify-between text-[13px] font-light text-muted-foreground">
            <span>Envío</span>
            {orden.ordenCompra.costoEnvio > 0 ? (
              <span className="font-medium tabular-nums text-foreground">
                {formatearPrecio(orden.ordenCompra.costoEnvio)}
              </span>
            ) : (
              <span className="text-[#85642f] dark:text-accent font-bold uppercase tracking-wider text-[11px]">
                Gratis
              </span>
            )}
          </div>

          <Separator className="my-4 border-border/60" />

          <div className="flex justify-between items-baseline">
            <span className="text-[11px] uppercase tracking-[0.08em] font-bold text-foreground">
              Total pagado
            </span>
            <span className="font-semibold tracking-tight tabular-nums text-[24px] text-foreground">
              {formatearPrecio(orden.ordenCompra.total)}
            </span>
          </div>

          <Separator className="my-4 border-border/60" />

          <div className="space-y-3 text-[11px] uppercase tracking-wider text-muted-foreground">
            <div className="flex items-center gap-3">
              <Calendar className="h-3.5 w-3.5 text-accent shrink-0" />
              <span>
                {format(orden.ordenCompra.createdAt, "d 'de' MMMM, yyyy", {
                  locale: es,
                })}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <CreditCard className="h-3.5 w-3.5 text-accent shrink-0" />
              <span className="truncate">
                ID Pago:{" "}
                <span className="font-mono font-semibold text-foreground/80">
                  {orden.ordenCompra.pagoId || "Pendiente"}
                </span>
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-sm border border-border/60 bg-secondary/20 p-4 flex items-start gap-2.5 text-[12px] text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-accent shrink-0 mt-0.5" />
        <span>Compra protegida por Perfume Libre y Mercado Pago.</span>
      </div>
    </div>
  );
}

async function obtenerItemOrden(
  ordenId: string,
  itemId: string,
): Promise<ItemDeOrdenDetallado | null> {
  const [ordenDb, itemsComprados] = await Promise.all([
    obtenerItemDeOrden(ordenId, itemId),
    obtenerCantidadDeProductosComprados(ordenId),
  ]);

  if (!ordenDb) {
    return null;
  }

  let nombreProducto = ordenDb.nombre;
  let imagenUrl = ordenDb.imagenUrl;
  let marca = ordenDb.marca;
  let vendedor = ordenDb.vendedor;

  const necesitaFallback = !nombreProducto || !imagenUrl;

  const [productoDetalle, datosEnvio] = await Promise.all([
    necesitaFallback
      ? obtenerDetallePerfume(ordenDb.productoId).catch(() => null)
      : Promise.resolve(null),
    obtenerHistorialEnvio(
      ordenDb.ordenCompra.envioId?.toString() || "",
      ordenDb.ordenCompra.estado,
    ),
  ]);

  if (productoDetalle) {
    nombreProducto = nombreProducto || productoDetalle.nombre;
    imagenUrl = imagenUrl || productoDetalle.imagenesUrl[0];
    marca = marca || productoDetalle.marca;
    vendedor = vendedor || productoDetalle.vendedor;
  }

  const estadoValidado = datosEnvio?.estadoActual
    ? EstadosOrden.parse(datosEnvio.estadoActual)
    : ordenDb.ordenCompra.estado;
  const { id: idItem, ...restoDeOrdenDb } = ordenDb;

  return {
    ...restoDeOrdenDb,
    idItem,
    ordenCompra: {
      ...ordenDb.ordenCompra,
      estado: estadoValidado,
      itemsComprados: itemsComprados || 1,
    },
    historialEnvio: datosEnvio?.historial || [],
    nombreProducto: nombreProducto || "Perfume Adquirido",
    vendedor: vendedor || "Vendedor Oficial",
    imagenUrl: imagenUrl || "/placeholder-perfume.jpg",
    marca: marca || "Marca Desconocida",
    tamaño: 100,
  };
}
