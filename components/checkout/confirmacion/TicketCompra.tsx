import Link from "next/link";
import { ChevronRight, Receipt, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn, formatearPrecio } from "@/lib/utils";

export default function TicketCompra({
  subtotal,
  costoEnvio,
  total,
  ordenId,
}: {
  subtotal: number;
  costoEnvio: number;
  total: number;
  ordenId: string;
}) {
  return (
    <div className="relative lg:sticky lg:top-32">
      <Card className="rounded-sm border-border/60 shadow-sm overflow-hidden bg-card py-0 gap-0">
        <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5 sm:px-6">
          <h2 className="text-[10px] sm:text-[11px] uppercase tracking-widest font-bold text-foreground flex items-center gap-2.5">
            <Receipt className="w-4 h-4 text-accent" />
            Resumen de cuenta
          </h2>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="space-y-3 text-[13px] font-light text-muted-foreground">
            <div className="flex justify-between items-center">
              <span>Subtotal productos</span>
              <span className="font-medium text-foreground tabular-nums">
                {formatearPrecio(subtotal)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span>Costo de envío</span>
              <span className="font-medium text-foreground tabular-nums">
                {costoEnvio > 0 ? formatearPrecio(costoEnvio) : "Gratis"}
              </span>
            </div>
          </div>

          <Separator className="border-border/60" />

          <div className="flex justify-between items-baseline py-1">
            <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground">
              Total a pagar
            </span>
            <span className="font-semibold tracking-[-0.02em] text-[22px] sm:text-[26px] text-foreground tabular-nums">
              {formatearPrecio(total)}
            </span>
          </div>

          <div className="pt-2 space-y-3">
            <Link
              href={`/checkout/pago?ordenId=${ordenId}`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full h-12 sm:h-13 text-[11px] sm:text-[12px] uppercase tracking-[0.14em] font-bold bg-foreground text-background hover:bg-foreground/90 transition-all rounded-sm shadow-sm flex items-center justify-center gap-2"
              )}
            >
              Pagar de forma segura
              <ChevronRight className="w-4 h-4 opacity-80" />
            </Link>

            <div className="flex items-center justify-center gap-2 text-[11px] font-light text-muted-foreground text-center pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>Pasarela de pago cifrada con validación segura.</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
