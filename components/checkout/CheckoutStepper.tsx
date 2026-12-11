"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import SiteBrand from "@/components/layout/SiteBrand";

const PASOS_CHECKOUT = [
  { key: "envio", label: "Envío", match: "/checkout/envio" },
  { key: "metodo", label: "Entrega", match: "/checkout/metodo-envio" },
  { key: "confirmacion", label: "Confirmación", match: "/checkout/confirmacion" },
  { key: "pago", label: "Pago", match: "/checkout/pago" },
] as const;

export default function CheckoutStepper() {
  const pathname = usePathname();
  const esResultado = pathname.startsWith("/checkout/resultado");

  const indiceActual = esResultado
    ? PASOS_CHECKOUT.length
    : PASOS_CHECKOUT.findIndex((p) => pathname.startsWith(p.match));

  return (
    <div className="w-full">
      <div className="container mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center min-w-0 flex-1">
          <Link
            href={esResultado ? "/compras" : "/carrito"}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {esResultado ? "Mis compras" : "Volver al carrito"}
            </span>
            <span className="sm:hidden">
              {esResultado ? "Compras" : "Carrito"}
            </span>
          </Link>
        </div>

        <div className="shrink-0">
          <SiteBrand />
        </div>

        <div className="flex items-center justify-end flex-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <Lock className="h-3 w-3 text-accent shrink-0" strokeWidth={1.75} />
            <span className="hidden sm:inline">Compra segura</span>
            <span className="sm:hidden">SSL</span>
          </span>
        </div>
      </div>

      {/* Barra de progreso de pasos */}
      <nav
        aria-label="Progreso de compra"
        className="border-t border-border/40 bg-secondary/20"
      >
        <div className="container mx-auto px-2 sm:px-4 md:px-8 py-2 sm:py-2.5 flex items-center justify-center">
          <ol className="flex items-center justify-between sm:justify-center w-full sm:w-auto gap-1 sm:gap-4">
            {PASOS_CHECKOUT.map((paso, idx) => {
              const completado = indiceActual > idx;
              const activo = indiceActual === idx;

              return (
                <li
                  key={paso.key}
                  className="flex items-center gap-1 sm:gap-4 shrink-0"
                >
                  <div className="flex items-center gap-1 sm:gap-2">
                    <span
                      className={cn(
                        "flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full text-[9px] sm:text-[10px] font-medium tabular-nums transition-colors border",
                        completado &&
                          "bg-accent text-accent-foreground border-accent",
                        activo &&
                          "bg-foreground text-background border-foreground",
                        !completado &&
                          !activo &&
                          "bg-background text-muted-foreground border-border/70"
                      )}
                    >
                      {completado ? (
                        <Check
                          className="h-2.5 w-2.5 sm:h-3 sm:w-3"
                          strokeWidth={2.5}
                        />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span
                      className={cn(
                        "text-[9px] tracking-[0.04em] sm:text-[11px] uppercase sm:tracking-[0.14em] whitespace-nowrap",
                        activo
                          ? "text-foreground font-semibold"
                          : completado
                            ? "text-foreground/80 font-medium"
                            : "text-muted-foreground"
                      )}
                    >
                      {paso.label}
                    </span>
                  </div>

                  {idx < PASOS_CHECKOUT.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-px w-2 sm:w-8 transition-colors",
                        completado ? "bg-accent/70" : "bg-border/70"
                      )}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
    </div>
  );
}
