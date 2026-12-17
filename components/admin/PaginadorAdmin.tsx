"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface PaginadorAdminProps {
  total: number;
  limite: number;
  paginaActual: number;
  etiqueta?: string;
}

/**
 * Calcula la secuencia de páginas y puntos suspensivos a mostrar para evitar
 * desbordamientos cuando hay muchas páginas.
 */
function generarItemsPaginacion(
  paginaActual: number,
  totalPaginas: number,
): Array<number | "ellipsis"> {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1);
  }

  const items: Array<number | "ellipsis"> = [1];

  const inicio = Math.max(2, paginaActual - 1);
  const fin = Math.min(totalPaginas - 1, paginaActual + 1);

  if (inicio > 2) {
    items.push("ellipsis");
  }

  for (let i = inicio; i <= fin; i++) {
    items.push(i);
  }

  if (fin < totalPaginas - 1) {
    items.push("ellipsis");
  }

  items.push(totalPaginas);
  return items;
}

export function PaginadorAdmin({
  total,
  limite,
  paginaActual,
  etiqueta = "registros",
}: PaginadorAdminProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (total === 0) return null;

  const totalPaginas = Math.max(1, Math.ceil(total / limite));
  const inicio = (paginaActual - 1) * limite + 1;
  const fin = Math.min(paginaActual * limite, total);
  const items = generarItemsPaginacion(paginaActual, totalPaginas);

  const cambiarPagina = (nuevaPagina: number) => {
    if (
      nuevaPagina < 1 ||
      nuevaPagina > totalPaginas ||
      nuevaPagina === paginaActual
    ) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (nuevaPagina === 1) {
      params.delete("page");
    } else {
      params.set("page", nuevaPagina.toString());
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
      <p className="text-[12px] text-muted-foreground">
        Mostrando{" "}
        <span className="font-medium text-foreground">
          {inicio}–{fin}
        </span>{" "}
        de <span className="font-medium text-foreground">{total}</span>{" "}
        {etiqueta}
      </p>

      <nav
        aria-label={`Paginación de ${etiqueta}`}
        className="flex items-center gap-1.5"
      >
        <Button
          variant="outline"
          size="icon"
          onClick={() => cambiarPagina(paginaActual - 1)}
          disabled={paginaActual <= 1}
          className="h-8 w-8 rounded-sm border-border/60 bg-card shadow-none"
          aria-label="Página anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-1">
          {items.map((item, idx) => {
            if (item === "ellipsis") {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-[12px] text-muted-foreground select-none"
                  aria-hidden="true"
                >
                  ...
                </span>
              );
            }

            const esActual = item === paginaActual;
            return (
              <Button
                key={item}
                variant={esActual ? "default" : "outline"}
                size="icon"
                onClick={() => cambiarPagina(item)}
                className={`h-8 w-8 rounded-sm text-[12px] shadow-none ${
                  esActual
                    ? "pointer-events-none font-semibold"
                    : "border-border/60 bg-card text-muted-foreground hover:text-foreground"
                }`}
                aria-label={`Página ${item}`}
                aria-current={esActual ? "page" : undefined}
              >
                {item}
              </Button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={() => cambiarPagina(paginaActual + 1)}
          disabled={paginaActual >= totalPaginas}
          className="h-8 w-8 rounded-sm border-border/60 bg-card shadow-none"
          aria-label="Página siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </nav>
    </div>
  );
}
