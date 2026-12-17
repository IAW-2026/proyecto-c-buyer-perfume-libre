"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatearPrecio } from "@/lib/money";
import { ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useState } from "react";
import { ContenidoFiltros } from "./filtros";

type Props = {
  children: ReactNode;
};

interface ChipFiltro {
  id: string;
  param: string;
  valor?: string;
  etiqueta: string;
}

const OPCIONES_ORDEN = [
  { value: "relevancia", label: "Más relevantes" },
  { value: "precio_asc", label: "Menor precio" },
  { value: "precio_desc", label: "Mayor precio" },
  { value: "calificacion", label: "Mejor calificados" },
];

export default function TiendaCatalogoClient({ children }: Props) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const ordenActual = searchParams.get("orden") ?? "relevancia";

  const chipsActivos: ChipFiltro[] = [];
  const q = searchParams.get("q");
  if (q) {
    chipsActivos.push({
      id: `q-${q}`,
      param: "q",
      etiqueta: `Búsqueda: "${q}"`,
    });
  }
  for (const m of searchParams.getAll("marca")) {
    chipsActivos.push({
      id: `marca-${m}`,
      param: "marca",
      valor: m,
      etiqueta: m,
    });
  }
  for (const g of searchParams.getAll("genero")) {
    chipsActivos.push({
      id: `genero-${g}`,
      param: "genero",
      valor: g,
      etiqueta: g,
    });
  }
  for (const t of searchParams.getAll("tamano")) {
    chipsActivos.push({
      id: `tamano-${t}`,
      param: "tamano",
      valor: t,
      etiqueta: `${t} ml`,
    });
  }
  const precioMin = searchParams.get("precioMin");
  if (precioMin && !Number.isNaN(Number(precioMin))) {
    chipsActivos.push({
      id: `precioMin-${precioMin}`,
      param: "precioMin",
      etiqueta: `Desde ${formatearPrecio(Number(precioMin))}`,
    });
  }
  const precioMax = searchParams.get("precioMax");
  if (precioMax && !Number.isNaN(Number(precioMax))) {
    chipsActivos.push({
      id: `precioMax-${precioMax}`,
      param: "precioMax",
      etiqueta: `Hasta ${formatearPrecio(Number(precioMax))}`,
    });
  }

  const quitarChip = (chip: ChipFiltro) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", "1");

    if (chip.valor !== undefined) {
      const actuales = params.getAll(chip.param);
      params.delete(chip.param);
      for (const v of actuales) {
        if (v !== chip.valor) params.append(chip.param, v);
      }
    } else {
      params.delete(chip.param);
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const limpiarTodos = () => {
    router.push(pathname, { scroll: false });
  };

  const cambiarOrden = (nuevoOrden: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", "1");
    if (!nuevoOrden || nuevoOrden === "relevancia") {
      params.delete("orden");
    } else {
      params.set("orden", nuevoOrden);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div className="flex flex-col space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="outline"
            aria-expanded={filtrosAbiertos}
            aria-controls="panel-filtros-desktop"
            onClick={() => setFiltrosAbiertos((value) => !value)}
            className={`hidden md:flex h-10 items-center gap-2 rounded-sm border px-4 transition-all duration-200 ${
              filtrosAbiertos
                ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-accent"
                : "border-border bg-card text-foreground hover:bg-secondary"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="text-[12px] font-semibold tracking-wide">
              Filtros
            </span>
            {chipsActivos.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">
                {chipsActivos.length}
              </span>
            )}
          </Button>

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    className="flex h-10 items-center gap-2 rounded-sm border px-4 border-border bg-card text-foreground hover:bg-secondary"
                  />
                }
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="text-[12px] font-semibold tracking-wide">
                  Filtros
                </span>
                {chipsActivos.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">
                    {chipsActivos.length}
                  </span>
                )}
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-[85vw] sm:w-87.5 overflow-y-auto"
              >
                <SheetHeader className="mb-4 text-left">
                  <SheetTitle className="text-lg font-bold">
                    Filtrar Perfumes
                  </SheetTitle>
                </SheetHeader>
                <ContenidoFiltros />
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
          <Select value={ordenActual} onValueChange={cambiarOrden}>
            <SelectTrigger
              aria-label="Ordenar fragancias"
              className="h-10 w-44 sm:w-48 rounded-sm border-border bg-card text-[12px] font-medium shadow-none"
            >
              <SelectValue placeholder="Ordenar por">
                {(value: string | null) =>
                  OPCIONES_ORDEN.find((op) => op.value === value)?.label ??
                  "Más relevantes"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-sm border-border bg-card">
              {OPCIONES_ORDEN.map((op) => (
                <SelectItem
                  key={op.value}
                  value={op.value}
                  className="text-[13px]"
                >
                  {op.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {chipsActivos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chipsActivos.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => quitarChip(chip)}
              aria-label={`Quitar filtro ${chip.etiqueta}`}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-sm border border-border bg-card text-[11px] font-medium text-foreground hover:border-foreground/50 hover:bg-secondary/60 transition-colors cursor-pointer"
            >
              <span>{chip.etiqueta}</span>
              <X className="h-3 w-3 text-muted-foreground" />
            </button>
          ))}
          <button
            type="button"
            onClick={limpiarTodos}
            className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground underline underline-offset-4 px-1.5 cursor-pointer"
          >
            Limpiar todo
          </button>
        </div>
      )}

      <div className="flex items-start">
        <aside
          id="panel-filtros-desktop"
          aria-label="Filtros del catálogo"
          inert={!filtrosAbiertos ? true : undefined}
          className={`hidden md:block shrink-0 overflow-y-auto overflow-x-hidden transition-all duration-300 ease-in-out [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full ${
            filtrosAbiertos
              ? "w-68 mr-4 max-h-[calc(100vh-160px)] opacity-100 visible"
              : "w-0 max-h-0 opacity-0 pointer-events-none invisible"
          }`}
        >
          <div className="w-64">
            <ContenidoFiltros />
          </div>
        </aside>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
