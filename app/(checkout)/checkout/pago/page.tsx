import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard, Lock, Receipt, ShieldCheck } from "lucide-react";
import { obtenerOrdenDeUsuario } from "@/actions/checkout";
import { obtenerEstadoOrdenDeUsuario } from "@/lib/services/ordenes";
import { EstadosOrden } from "@/schema/perfume.schema";
import CheckoutPayment from "@/components/checkout/CheckoutPayment";
import ResumenOrdenMovil from "@/components/checkout/ResumenOrdenMovil";
import { centavosAPesos, cn, formatearPrecio } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default async function PagoRealPage({
  searchParams,
}: {
  searchParams: Promise<{ ordenId?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { ordenId } = await searchParams;
  if (!ordenId) redirect("/carrito");

  let orden;
  try {
    orden = await obtenerOrdenDeUsuario(ordenId, [
      EstadosOrden.enum.PENDIENTE,
      EstadosOrden.enum.CANCELADO,
    ]);
  } catch {
    const estadoOrden = await obtenerEstadoOrdenDeUsuario(ordenId, userId);
    if (!estadoOrden) {
      redirect("/carrito");
    }

    return (
      <div className="w-full flex-1 bg-secondary/15 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-border/60 shadow-sm bg-card rounded-sm overflow-hidden py-0 gap-0">
          <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] uppercase tracking-widest font-bold text-foreground">
              <span className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-accent" />
                Estado de la orden
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                #{ordenId.slice(0, 8)}
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-6 text-center space-y-5">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-700" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-serif text-[24px] font-normal text-foreground leading-tight">
                Esta orden ya fue pagada
              </h1>
              <p className="text-[13px] font-light text-muted-foreground leading-relaxed">
                Tu pago ya se encuentra acreditado y no necesitás volver a
                abonarlo.
              </p>
            </div>
            <Link
              href="/compras"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full h-11 text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90",
              )}
            >
              Ver mis pedidos
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalAPagar = centavosAPesos(orden.total);
  const subtotalProductos = orden.total - orden.costoEnvio;

  return (
    <div className="w-full flex-1 bg-secondary/15 py-8 md:py-12">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="mb-5">
          <Link
            href={`/checkout/confirmacion?ordenId=${orden.id}`}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la confirmación
          </Link>
        </div>

        <div className="mb-6 sm:mb-8">
          <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-foreground leading-[1.1] tracking-tight">
            Finaliza tu pago
          </h1>
          <p className="text-[13px] sm:text-[14px] font-light text-muted-foreground mt-2">
            Elegí tu medio de pago preferido para completar la orden.
          </p>
        </div>

        <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-10 items-start">
          <ResumenOrdenMovil
            ordenId={orden.id}
            subtotalProductos={subtotalProductos}
            costoEnvio={orden.costoEnvio}
            total={orden.total}
          />

          {/* COLUMNA IZQUIERDA: Formulario de Pago */}
          <Card className="border-border/60 shadow-sm bg-card w-full rounded-sm overflow-hidden py-0 gap-0">
            <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5 sm:px-6">
              <div className="flex items-center gap-2.5 text-[10px] sm:text-[11px] uppercase tracking-widest font-bold text-foreground">
                <CreditCard className="w-4 h-4 text-accent" />
                Método de pago
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <CheckoutPayment total={totalAPagar} ordenId={orden.id} />
            </CardContent>
          </Card>

          {/* COLUMNA DERECHA: Resumen solo en escritorio */}
          <div className="hidden lg:block w-full lg:sticky lg:top-32 space-y-5">
            <Card className="border-border/60 shadow-sm bg-card rounded-sm overflow-hidden py-0 gap-0">
              <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5 sm:px-6">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-widest font-bold text-foreground flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-accent" />
                    Resumen de tu orden
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    #{orden.id.slice(0, 8)}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-5 sm:p-6 space-y-4">
                <div className="space-y-3 text-[13px] font-light text-muted-foreground">
                  <div className="flex justify-between items-center">
                    <span>Subtotal productos</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatearPrecio(subtotalProductos)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Costo de envío</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {orden.costoEnvio === 0
                        ? "Gratis"
                        : formatearPrecio(orden.costoEnvio)}
                    </span>
                  </div>
                </div>

                <Separator className="border-border/60" />

                <div className="flex justify-between items-baseline">
                  <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground">
                    Total a pagar
                  </span>
                  <span className="font-semibold tracking-[-0.02em] text-[24px] sm:text-[26px] text-foreground tabular-nums">
                    {formatearPrecio(orden.total)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="rounded-sm border border-border/50 bg-card p-5 space-y-3">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Lock className="w-4 h-4 text-accent shrink-0" />
                <p className="text-[12px] font-light">
                  Pago procesado bajo estándares de seguridad PCI-DSS.
                </p>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <p className="text-[12px] font-light">
                  Tus datos están cifrados de extremo a extremo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
