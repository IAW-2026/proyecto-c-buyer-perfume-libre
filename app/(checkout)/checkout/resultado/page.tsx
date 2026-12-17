import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { CheckCircle2, Clock, Package, Receipt, Truck, XCircle } from "lucide-react";
import { obtenerResumenOrdenResultado } from "@/lib/services/ordenes";
import { EstadosOrden } from "@/schema/perfume.schema";
import { formatearPrecio } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ payment_id?: string; ordenId?: string }>;
};

export const metadata: Metadata = {
  title: "Estado del Pago - Perfume Libre",
};

export default async function CheckoutResultadoPage({ searchParams }: Props) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { payment_id, ordenId } = await searchParams;

  // Si no hay ID de pago de Mercado Pago ni orden, lo mandamos al carrito
  if (!payment_id || !ordenId) redirect("/carrito");

  const orden = await obtenerResumenOrdenResultado(ordenId, userId);
  if (!orden) redirect("/compras");

  const estadoValidado = EstadosOrden.parse(orden.estado);
  const ordenCancelada = estadoValidado === EstadosOrden.enum.CANCELADO;
  const ordenPendiente = estadoValidado === EstadosOrden.enum.PENDIENTE;
  const ordenAprobada = !ordenCancelada && !ordenPendiente;

  return (
    <div className="w-full bg-secondary/15 flex flex-1 items-center justify-center px-4 py-10 md:py-14">
      <div className="w-full max-w-lg shadow-sm border border-border/60 rounded-sm bg-card overflow-hidden">
        <div className="border-b border-border/40 bg-secondary/30 px-6 py-5 text-center">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-1.5">
            <Receipt className="h-3.5 w-3.5" />
            Comprobante
          </div>
          <h1 className="font-serif text-[24px] sm:text-[26px] font-normal text-foreground tracking-tight">
            Resumen de tu transacción
          </h1>
          <p className="text-[12px] text-muted-foreground mt-1.5">
            Orden{" "}
            <span className="font-mono text-foreground/80">#{orden.id}</span>
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Estado verificado de la orden */}
          <div className="flex flex-col items-center text-center gap-3 pt-1">
            {ordenAprobada && (
              <>
                <div className="h-12 w-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-serif text-[22px] font-normal text-foreground leading-tight">
                    ¡Tu pago fue aprobado!
                  </h2>
                  <p className="text-[13px] font-light text-muted-foreground">
                    Confirmamos tu compra y ya estamos preparando el envío.
                  </p>
                </div>
              </>
            )}

            {ordenPendiente && (
              <>
                <div className="h-12 w-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-amber-700" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-serif text-[22px] font-normal text-foreground leading-tight">
                    Tu pago está en proceso
                  </h2>
                  <p className="text-[13px] font-light text-muted-foreground">
                    Apenas se acredite la operación vas a ver la confirmación en
                    tus pedidos.
                  </p>
                </div>
              </>
            )}

            {ordenCancelada && (
              <>
                <div className="h-12 w-12 rounded-full bg-destructive/10 border border-destructive/25 flex items-center justify-center">
                  <XCircle className="h-6 w-6 text-destructive" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-serif text-[22px] font-normal text-foreground leading-tight">
                    No se pudo completar el pago
                  </h2>
                  <p className="text-[13px] font-light text-muted-foreground">
                    El pago fue rechazado o cancelado. Podés volver a intentar
                    con otro medio de pago.
                  </p>
                </div>
              </>
            )}
          </div>

          <Separator className="border-border/60" />

          {/* Detalle de la orden */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[12px] text-muted-foreground">
              <span>Operación de pago</span>
              <span className="font-mono text-foreground/80">
                #{orden.pagoId || payment_id}
              </span>
            </div>

            <div className="rounded-sm border border-border/50 bg-secondary/15 p-4 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <Package className="h-3.5 w-3.5 text-accent" />
                Detalle de la orden
              </div>

              <div className="space-y-2">
                {orden.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {item.nombre || "Fragancia"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Cantidad: {item.cantidad}
                      </p>
                    </div>
                    <span className="font-medium text-foreground tabular-nums shrink-0">
                      {formatearPrecio(item.precio * item.cantidad)}
                    </span>
                  </div>
                ))}
              </div>

              <Separator className="border-border/50" />

              <div className="flex items-center justify-between text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-accent" />
                  {orden.operadorEnvio} · {orden.servicioEnvio}
                </span>
                <span className="tabular-nums text-foreground">
                  {orden.costoEnvio > 0
                    ? formatearPrecio(orden.costoEnvio)
                    : "Gratis"}
                </span>
              </div>

              <Separator className="border-border/50" />

              <div className="flex items-baseline justify-between pt-0.5">
                <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground">
                  Total
                </span>
                <span className="text-[20px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
                  {formatearPrecio(orden.total)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {ordenCancelada && (
              <Link
                href={`/checkout/pago?ordenId=${ordenId}`}
                className="w-full h-12 flex items-center justify-center text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all shadow-sm"
              >
                Volver a intentar el pago
              </Link>
            )}

            <Link
              href="/compras"
              className={
                ordenCancelada
                  ? "w-full h-12 flex items-center justify-center text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm border border-border/60 text-foreground hover:bg-secondary/60 transition-all"
                  : "w-full h-12 flex items-center justify-center text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all shadow-sm"
              }
            >
              Ver mis pedidos
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
