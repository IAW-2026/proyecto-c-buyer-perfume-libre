"use client";

import { useState } from "react";
import { ChevronDown, Lock, Receipt, ShieldCheck } from "lucide-react";
import { cn, formatearPrecio } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

export default function ResumenOrdenMovil({
  ordenId,
  subtotalProductos,
  costoEnvio,
  total,
}: {
  ordenId: string;
  subtotalProductos: number;
  costoEnvio: number;
  total: number;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="lg:hidden rounded-sm border border-border/60 bg-card shadow-2xs overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 bg-secondary/30 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Receipt className="h-4 w-4 text-accent shrink-0" />
          <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground truncate">
            Resumen de tu orden
          </span>
          <span className="font-mono text-[10px] text-muted-foreground shrink-0">
            #{ordenId.slice(0, 8)}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200",
              abierto && "rotate-180",
            )}
          />
        </div>

        <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground tabular-nums shrink-0">
          {formatearPrecio(total)}
        </span>
      </button>

      {abierto && (
        <div className="p-4 border-t border-border/40 space-y-3 bg-card animate-in fade-in duration-150">
          <div className="space-y-2 text-[13px] font-light text-muted-foreground">
            <div className="flex justify-between items-center">
              <span>Subtotal productos</span>
              <span className="font-medium text-foreground tabular-nums">
                {formatearPrecio(subtotalProductos)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span>Costo de envío</span>
              <span className="font-medium text-foreground tabular-nums">
                {costoEnvio > 0 ? formatearPrecio(costoEnvio) : "Gratis"}
              </span>
            </div>
          </div>

          <Separator className="border-border/50" />

          <div className="flex justify-between items-baseline">
            <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-foreground">
              Total a pagar
            </span>
            <span className="text-[18px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
              {formatearPrecio(total)}
            </span>
          </div>

          <div className="pt-1 space-y-1.5 text-[11px] font-light text-muted-foreground">
            <p className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-accent shrink-0" />
              Pago procesado bajo estándares PCI-DSS.
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              Datos cifrados de extremo a extremo.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
