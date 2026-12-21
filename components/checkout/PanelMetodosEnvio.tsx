"use client";

import React, { useState, useTransition } from "react";
import { ArrowRight, CheckCircle2, Loader2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { iniciarProcesamientoCompra } from "@/actions/checkout";
import { OpcionEnvio } from "@/lib/mockEnvios";
import { cn, formatearPrecio } from "@/lib/utils";
import { toast } from "sonner";

const obtenerIdVirtual = (opcion: OpcionEnvio) => {
  return `${opcion.operador}-${opcion.tipo_servicio}`;
};

export default function PanelMetodosEnvio({
  opciones,
  direccionId,
  productosIds,
  esCompraDirecta,
  cantidadDirecta = 1,
}: {
  opciones: OpcionEnvio[];
  direccionId: string;
  productosIds: string[];
  esCompraDirecta: boolean;
  cantidadDirecta?: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [seleccionadoId, setSeleccionadoId] = useState<string | undefined>();

  const opcionSeleccionada =
    opciones.find((o) => obtenerIdVirtual(o) === seleccionadoId) ?? opciones[0];

  const handleConfirmarEnvio = () => {
    if (!opcionSeleccionada) return;

    startTransition(async () => {
      try {
        const res = await iniciarProcesamientoCompra({
          direccionId,
          datosEnvio: opcionSeleccionada,
          productosIds,
          esCompraDirecta,
          cantidadDirecta,
        });

        if (res && !res.success) {
          toast.error(res.error.message);
        }
      } catch {
        // En Next.js, redirect() arroja NEXT_REDIRECT que en el cliente es manejado por el router
      }
    });
  };

  return (
    <div className="flex flex-col">
      <div className="divide-y divide-border/40 border-b border-border/40">
        {opciones.map((opcion) => {
          const idVirtual = obtenerIdVirtual(opcion);
          const isSelected =
            seleccionadoId === idVirtual ||
            (!seleccionadoId && idVirtual === obtenerIdVirtual(opciones[0]));

          return (
            <label
              key={idVirtual}
              className={cn(
                "flex items-center justify-between p-5 sm:px-6 cursor-pointer transition-colors hover:bg-secondary/20 border-l-2",
                isSelected
                  ? "border-l-accent bg-accent/5"
                  : "border-l-transparent"
              )}
              onClick={() => setSeleccionadoId(idVirtual)}
            >
              <div className="flex items-center flex-1 min-w-0 gap-4">
                <div className="shrink-0">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                      isSelected
                        ? "border-accent bg-accent"
                        : "border-muted-foreground/30"
                    )}
                  >
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-background" />
                    )}
                  </div>
                </div>

                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2">
                    <Truck
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isSelected ? "text-accent" : "text-muted-foreground"
                      )}
                    />
                    <span className="font-serif text-[17px] sm:text-[18px] font-normal text-foreground truncate">
                      {opcion.operador}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-[12px] font-light text-muted-foreground uppercase tracking-[0.08em] mt-1 truncate">
                    {opcion.tipo_servicio}{" "}
                    <span className="mx-1.5 text-border/80">·</span> Llega en{" "}
                    {opcion.demora_dias}{" "}
                    {opcion.demora_dias === 1 ? "día hábil" : "días hábiles"}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0 pl-4">
                <span className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
                  {opcion.precio === 0
                    ? "Gratis"
                    : formatearPrecio(opcion.precio * 100)}
                </span>
              </div>
            </label>
          );
        })}
      </div>

      <div className="p-5 sm:p-6 bg-secondary/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-[12px] font-light text-muted-foreground">
          Revisarás el resumen final antes de ingresar los datos de pago.
        </p>

        <Button
          className="h-12 w-full sm:w-auto sm:min-w-60 text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all shadow-sm cursor-pointer"
          disabled={
            !opcionSeleccionada || isPending || productosIds.length === 0
          }
          onClick={handleConfirmarEnvio}
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Procesando...
            </>
          ) : (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Confirmar Envío
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
