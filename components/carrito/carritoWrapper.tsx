"use client";

import { useEffect, useState, useMemo } from "react";
import {
  actualizarCantidadEnCarrito,
  eliminarDelCarrito,
} from "@/actions/carrito";
import { ItemCarrito } from "@/schema/perfume.schema";
import CarritoVacio from "./CarritoVacio";
import ProductCardCarrito from "./productCardCarrito";
import { cn, formatearPrecio } from "@/lib/utils";
import { Separator } from "../ui/separator";
import { Card } from "../ui/card";
import Link from "next/link";
import { buttonVariants } from "../ui/button";
import { CheckCircle2, Circle, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

export function CarritoWrapper({
  productosIniciales,
}: {
  productosIniciales: ItemCarrito[];
}) {
  const [productos, setProductos] = useState<ItemCarrito[]>(productosIniciales);
  const [prevProductosIniciales, setPrevProductosIniciales] =
    useState<ItemCarrito[]>(productosIniciales);
  const [eliminandoIds, setEliminandoIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [actualizandoIds, setActualizandoIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Sincronizar si cambian las props del servidor sin disparar renders en cascada desde useEffect
  if (prevProductosIniciales !== productosIniciales) {
    setPrevProductosIniciales(productosIniciales);
    setProductos(productosIniciales);
  }

  const hayMutacionEnCurso =
    eliminandoIds.size > 0 || actualizandoIds.size > 0;

  // Red de seguridad ante recargas o cierre de pestaña mientras hay una mutación en vuelo
  useEffect(() => {
    if (!hayMutacionEnCurso) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hayMutacionEnCurso]);

  // Agrupar por vendedor
  const vendedores = useMemo(() => {
    const mapa = new Map<string, ItemCarrito[]>();
    for (const prod of productos) {
      const grupo = mapa.get(prod.vendedor) ?? [];
      grupo.push(prod);
      mapa.set(prod.vendedor, grupo);
    }
    return mapa;
  }, [productos]);

  const nombresVendedores = Array.from(vendedores.keys());
  const hayMultiplesVendedores = nombresVendedores.length > 1;

  const [vendedorSeleccionado, setVendedorSeleccionado] = useState<string>(
    hayMultiplesVendedores ? "" : (nombresVendedores[0] ?? ""),
  );

  // Si luego de eliminar queda un único vendedor, seleccionarlo automáticamente
  const vendedorActivo = hayMultiplesVendedores
    ? vendedores.has(vendedorSeleccionado)
      ? vendedorSeleccionado
      : ""
    : (nombresVendedores[0] ?? "");

  if (productos.length === 0) {
    return <CarritoVacio bloqueado={hayMutacionEnCurso} />;
  }

  const handleCambiarCantidad = async (id: string, nuevaCantidad: number) => {
    if (nuevaCantidad < 1) return;
    if (actualizandoIds.has(id) || eliminandoIds.has(id)) return;

    setActualizandoIds((prev) => new Set(prev).add(id));
    try {
      const res = await actualizarCantidadEnCarrito({
        productoId: id,
        nuevaCantidad,
      });
      if (res.success) {
        setProductos((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, cantidad: res.data.nuevaCantidad } : p,
          ),
        );
      } else {
        toast.error(res.error.message);
      }
    } catch {
      toast.error("No se pudo actualizar la cantidad");
    } finally {
      setActualizandoIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleEliminar = async (id: string) => {
    if (eliminandoIds.has(id) || actualizandoIds.has(id)) return;

    setEliminandoIds((prev) => new Set(prev).add(id));
    try {
      const res = await eliminarDelCarrito({ productoId: id });
      if (res.success) {
        setProductos((prev) => prev.filter((p) => p.id !== id));
      } else {
        toast.error(res.error.message);
      }
    } catch {
      toast.error("No se pudo eliminar el producto del carrito");
    } finally {
      setEliminandoIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const productosSeleccionados = vendedorActivo
    ? (vendedores.get(vendedorActivo) ?? [])
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pb-24 lg:pb-0">
      <div className="lg:col-span-8 flex flex-col gap-6 lg:gap-8">
        {hayMultiplesVendedores && (
          <AvisoMultiplesVendedores count={nombresVendedores.length} />
        )}

        {nombresVendedores.map((vendedor) => {
          const productosGrupo = vendedores.get(vendedor) ?? [];
          const seleccionado = vendedorActivo === vendedor;

          return (
            <GrupoVendedor
              key={vendedor}
              vendedor={vendedor}
              productos={productosGrupo}
              seleccionado={seleccionado}
              seleccionable={hayMultiplesVendedores}
              eliminandoIds={eliminandoIds}
              actualizandoIds={actualizandoIds}
              bloqueado={hayMutacionEnCurso}
              onSeleccionar={() => setVendedorSeleccionado(vendedor)}
              onCambiarCantidad={handleCambiarCantidad}
              onEliminar={handleEliminar}
            />
          );
        })}
      </div>

      <ResumenCompra
        productos={productosSeleccionados}
        vendedorSeleccionado={vendedorActivo}
        hayMultiplesVendedores={hayMultiplesVendedores}
        hayMutacionEnCurso={hayMutacionEnCurso}
      />
    </div>
  );
}

// ─── Aviso ────────────────────────────────────────────────────────────────────

function AvisoMultiplesVendedores({ count }: { count: number }) {
  return (
    <div className="flex items-start gap-3 rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-400">
      <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        Tenés productos de{" "}
        <span className="font-semibold">{count} vendedores distintos</span>.
        Solo podés comprarle a un vendedor por orden. Seleccioná el grupo con el
        que querés continuar.
      </p>
    </div>
  );
}

// ─── Grupo por vendedor ───────────────────────────────────────────────────────

function GrupoVendedor({
  vendedor,
  productos,
  seleccionado,
  seleccionable,
  eliminandoIds,
  actualizandoIds,
  bloqueado,
  onSeleccionar,
  onCambiarCantidad,
  onEliminar,
}: {
  vendedor: string;
  productos: ItemCarrito[];
  seleccionado: boolean;
  seleccionable: boolean;
  eliminandoIds: Set<string>;
  actualizandoIds: Set<string>;
  bloqueado: boolean;
  onSeleccionar: () => void;
  onCambiarCantidad: (id: string, cant: number) => void;
  onEliminar: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        "rounded-sm border transition-all duration-200",
        seleccionable && seleccionado
          ? "border-foreground/30 shadow-sm"
          : seleccionable
            ? "border-border/50 opacity-60 hover:opacity-80"
            : "border-border/50",
      )}
    >
      {/* Header del grupo */}
      <button
        type="button"
        onClick={seleccionable ? onSeleccionar : undefined}
        disabled={!seleccionable || bloqueado}
        className={cn(
          "w-full flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-border/40",
          seleccionable && !bloqueado
            ? "cursor-pointer hover:bg-secondary/20 transition-colors"
            : "cursor-default",
        )}
        aria-pressed={seleccionable ? seleccionado : undefined}
      >
        <div className="flex items-center gap-2.5">
          {seleccionable &&
            (seleccionado ? (
              <CheckCircle2 className="h-4 w-4 text-foreground shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
            ))}
          <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-foreground">
            {vendedor}
          </span>
          <span className="text-[11px] text-muted-foreground font-normal">
            · {productos.length}{" "}
            {productos.length === 1 ? "producto" : "productos"}
          </span>
        </div>

        {seleccionable && (
          <span
            className={cn(
              "text-[11px] font-medium transition-colors",
              seleccionado ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {seleccionado ? "Seleccionado" : "Seleccionar"}
          </span>
        )}
      </button>

      {/* Productos */}
      <div className="flex flex-col gap-0 divide-y divide-border/30">
        {productos.map((producto) => (
          <div key={producto.id} className="p-3.5 sm:p-5">
            <ProductCardCarrito
              producto={producto}
              estaEliminando={eliminandoIds.has(producto.id)}
              estaActualizando={actualizandoIds.has(producto.id)}
              onCambiarCantidad={onCambiarCantidad}
              onEliminar={onEliminar}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Resumen ──────────────────────────────────────────────────────────────────

function ResumenCompra({
  productos,
  vendedorSeleccionado,
  hayMultiplesVendedores,
  hayMutacionEnCurso,
}: {
  productos: ItemCarrito[];
  vendedorSeleccionado: string;
  hayMultiplesVendedores: boolean;
  hayMutacionEnCurso: boolean;
}) {
  const total = calcularTotal(productos);
  const puedeComprar =
    !!vendedorSeleccionado && productos.length > 0 && !hayMutacionEnCurso;
  const mostrarTotal = !!vendedorSeleccionado && productos.length > 0;

  return (
    <>
      <div className="lg:col-span-4">
        <Card className="sticky top-24 rounded-sm border border-border/60 bg-card shadow-sm h-fit">
          <div className="p-5 sm:p-6">
            <h2 className="text-[13px] uppercase tracking-[0.08em] font-bold text-foreground mb-5">
              Resumen de compra
            </h2>

            <div className="space-y-4">
              {mostrarTotal ? (
                <ResumenProductos productos={productos} />
              ) : (
                <p className="text-[12px] text-muted-foreground">
                  Seleccioná un vendedor para ver el resumen.
                </p>
              )}

              <Separator className="my-4 border-border/60" />

              <ResumenTotal total={total} mostrar={mostrarTotal} />

              <div className="hidden lg:block">
                <BotonContinuarCompra
                  productos={productos}
                  habilitado={puedeComprar}
                  hayMultiplesVendedores={hayMultiplesVendedores}
                  hayMutacionEnCurso={hayMutacionEnCurso}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Barra fija inferior solo en móvil */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-border/60 bg-card/95 backdrop-blur-md px-4 py-3 shadow-[0_-4px_20px_rgba(28,21,16,0.08)]">
        <div className="container mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-muted-foreground">
              Subtotal
            </p>
            <p className="text-[18px] font-semibold tracking-[-0.02em] text-foreground tabular-nums leading-tight">
              {mostrarTotal ? formatearPrecio(total) : "—"}
            </p>
          </div>

          <div className="shrink-0">
            <BotonContinuarCompra
              compacto
              productos={productos}
              habilitado={puedeComprar}
              hayMultiplesVendedores={hayMultiplesVendedores}
              hayMutacionEnCurso={hayMutacionEnCurso}
            />
          </div>
        </div>
      </div>
    </>
  );
}

function ResumenProductos({ productos }: { productos: ItemCarrito[] }) {
  return (
    <div className="flex flex-col gap-2.5 text-[13px] font-light text-muted-foreground">
      {productos.map((prod) => (
        <div className="flex justify-between items-start gap-3" key={prod.id}>
          <span className="truncate">
            {prod.nombre}{" "}
            <span className="text-[11px] opacity-60">({prod.cantidad})</span>
          </span>
          <span className="font-medium text-foreground shrink-0 tabular-nums">
            {formatearPrecio(prod.precio * prod.cantidad)}
          </span>
        </div>
      ))}
    </div>
  );
}

function ResumenTotal({ total, mostrar }: { total: number; mostrar: boolean }) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-[11px] uppercase tracking-[0.08em] font-bold text-foreground">
        Subtotal
      </span>
      <span className="font-light tracking-[-0.02em] text-[24px] text-foreground tabular-nums">
        {mostrar ? formatearPrecio(total) : "—"}
      </span>
    </div>
  );
}

function BotonContinuarCompra({
  productos,
  habilitado,
  hayMultiplesVendedores,
  hayMutacionEnCurso,
  compacto = false,
}: {
  productos: ItemCarrito[];
  habilitado: boolean;
  hayMultiplesVendedores: boolean;
  hayMutacionEnCurso: boolean;
  compacto?: boolean;
}) {
  const href = useMemo(() => {
    if (!habilitado) return "#";
    const ids = productos.map((p) => p.id).join(",");
    return `/checkout/envio?items=${ids}`;
  }, [habilitado, productos]);

  return (
    <Link
      href={href}
      aria-disabled={!habilitado}
      tabIndex={habilitado ? undefined : -1}
      onClick={(e) => {
        if (!habilitado) e.preventDefault();
      }}
      className={cn(
        buttonVariants({ variant: "default" }),
        compacto
          ? "h-11 px-5 text-[11px] uppercase tracking-wider font-semibold transition-all rounded-sm shadow-sm flex items-center justify-center gap-2"
          : "w-full mt-6 h-14 text-[13px] uppercase tracking-wider font-semibold transition-all rounded-sm shadow-md flex items-center justify-center gap-2",
        habilitado
          ? "bg-foreground text-background hover:bg-foreground/90 hover:shadow-lg"
          : "pointer-events-none bg-muted text-muted-foreground shadow-none",
      )}
    >
      {hayMutacionEnCurso ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Actualizando carrito...
        </>
      ) : hayMultiplesVendedores && !habilitado ? (
        "Seleccioná un vendedor"
      ) : (
        "Continuar compra"
      )}
    </Link>
  );
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function calcularTotal(productos: ItemCarrito[]) {
  return productos.reduce((acc, prod) => acc + prod.precio * prod.cantidad, 0);
}
