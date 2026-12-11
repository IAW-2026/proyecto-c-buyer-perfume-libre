"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShieldCheck, Truck, UserCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { BotonAgregarCarrito } from "@/components/carrito/botonAgregarCarrito";
import { cn } from "@/lib/utils";

export default function ProductActionsClient({
  perfumeId,
}: {
  perfumeId: string;
}) {
  const [cantidad, setCantidad] = useState(1);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <span className="text-[11px] uppercase font-bold tracking-widest text-muted-foreground">
          Cantidad
        </span>
        <div className="inline-flex items-center rounded-sm border border-border bg-card">
          <button
            type="button"
            aria-label="Disminuir cantidad"
            disabled={cantidad <= 1}
            onClick={() => setCantidad((c) => Math.max(1, c - 1))}
            className="h-9 w-9 inline-flex items-center justify-center text-foreground hover:bg-secondary/60 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span
            aria-live="polite"
            className="w-10 text-center text-[13px] font-semibold tabular-nums text-foreground"
          >
            {cantidad}
          </span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            disabled={cantidad >= 10}
            onClick={() => setCantidad((c) => Math.min(10, c + 1))}
            className="h-9 w-9 inline-flex items-center justify-center text-foreground hover:bg-secondary/60 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Link
          href={`/checkout/envio?items=${perfumeId}&directo=true&cantidad=${cantidad}`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "w-full text-[13px] uppercase tracking-wider font-semibold h-14 bg-foreground text-background hover:bg-foreground/90 transition-all rounded-sm",
          )}
        >
          Comprar ahora
        </Link>
        <BotonAgregarCarrito
          perfumeId={perfumeId}
          cantidad={cantidad}
          variant="outline"
          size="lg"
          className="w-full text-[13px] uppercase tracking-wider font-semibold h-14 border border-border bg-transparent text-foreground hover:border-accent hover:text-accent transition-all rounded-sm"
        />
      </div>

      <div className="rounded-sm border border-border/60 bg-secondary/25 p-4 space-y-2.5 text-[12px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <Truck className="h-4 w-4 text-accent shrink-0" />
          <span>
            Envío a todo el país con Correo Argentino, Andreani u OCA.
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 text-accent shrink-0" />
          <span>
            Compra protegida: tu pago se procesa de forma segura con Mercado
            Pago.
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <UserCheck className="h-4 w-4 text-accent shrink-0" />
          <span>
            Vendedor verificado con reputación basada en compras entregadas.
          </span>
        </div>
      </div>
    </div>
  );
}
