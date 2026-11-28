"use client";

import Link from "next/link";
import { buttonVariants } from "../ui/button";
import { cn } from "@/lib/utils";

export default function CarritoVacio({
  bloqueado = false,
}: {
  bloqueado?: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-sm border border-border/50 bg-card px-6 py-20 text-center shadow-sm">
      <h2 className="font-serif text-[clamp(24px,3vw,32px)] font-normal text-foreground mb-3">
        Tu carrito de compras está vacío
      </h2>
      <p className="mx-auto max-w-md text-[14px] font-light text-muted-foreground leading-relaxed mb-8">
        No tienes productos agregados a tu carrito actual. Explora nuestro
        catálogo y encuentra tu fragancia ideal.
      </p>
      <Link
        href="/?page=1"
        aria-disabled={bloqueado || undefined}
        tabIndex={bloqueado ? -1 : undefined}
        onClick={(e) => {
          if (bloqueado) e.preventDefault();
        }}
        className={cn(
          buttonVariants({ variant: "default", size: "lg" }),
          "h-12 px-8 text-[11px] uppercase tracking-widest font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all",
          bloqueado && "pointer-events-none opacity-50",
        )}
      >
        Ir a buscar perfumes
      </Link>
    </div>
  );
}
