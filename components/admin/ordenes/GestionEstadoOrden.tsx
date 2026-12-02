"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { actualizarEstadoOrdenAdmin } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EstadoOrden } from "@/lib/generated/prisma/enums";
import { cn, obtenerLabelEstado } from "@/lib/utils";
import {
  COLOR_ESTADOS,
  EstadoOrdenType,
  EstadosOrden,
} from "@/schema/perfume.schema";

interface GestionEstadoOrdenProps {
  ordenId: string;
  estadoActual: EstadoOrden;
}

export function GestionEstadoOrden({
  ordenId,
  estadoActual,
}: GestionEstadoOrdenProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [estadoSeleccionado, setEstadoSeleccionado] =
    useState<EstadoOrdenType>(estadoActual);
  const [prevEstado, setPrevEstado] = useState<EstadoOrden>(estadoActual);

  if (prevEstado !== estadoActual) {
    setPrevEstado(estadoActual);
    setEstadoSeleccionado(estadoActual);
  }

  const sinCambios = estadoSeleccionado === estadoActual;

  const handleActualizar = () => {
    if (sinCambios) return;

    startTransition(async () => {
      const res = await actualizarEstadoOrdenAdmin(
        ordenId,
        estadoSeleccionado as EstadoOrden,
      );

      if (res.success) {
        toast.success(
          `Estado actualizado a ${obtenerLabelEstado(estadoSeleccionado)}`,
        );
        router.refresh();
      } else {
        toast.error(res.error ?? "No se pudo actualizar el estado de la orden");
      }
    });
  };

  return (
    <Card className="rounded-sm border-border/60 shadow-sm overflow-hidden bg-card py-0 gap-0">
      <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 pb-3 sm:pb-4 pt-4 sm:pt-5 px-4 sm:px-6">
        <CardTitle className="text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 text-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-accent" /> Gestión de
          Estado
        </CardTitle>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
            Estado actual
          </span>
          <Badge
            variant="secondary"
            className={cn(
              COLOR_ESTADOS[estadoActual],
              "uppercase tracking-widest font-bold text-[9px] rounded-sm px-2 py-0.5 border-none shadow-none",
            )}
          >
            {obtenerLabelEstado(estadoActual)}
          </Badge>
        </div>

        <p className="text-[12px] font-light text-muted-foreground leading-relaxed">
          Herramienta de soporte para ajustar manualmente el estado ante
          incidencias de webhooks, reclamos o logística.
        </p>

        <div className="space-y-3 pt-1">
          <Select
            value={estadoSeleccionado}
            onValueChange={(value) => {
              if (value) {
                setEstadoSeleccionado(value as EstadoOrdenType);
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              aria-label="Seleccionar nuevo estado de la orden"
              className="w-full h-10 text-[13px] bg-secondary/20 border-border/60 focus:ring-accent rounded-sm shadow-none"
            >
              <SelectValue placeholder="Seleccionar estado">
                {(value: EstadoOrdenType | null) =>
                  value ? obtenerLabelEstado(value) : "Seleccionar estado"
                }
              </SelectValue>
            </SelectTrigger>

            <SelectContent className="rounded-sm border-border/60 bg-card">
              {Object.values(EstadosOrden.enum).map((estado) => (
                <SelectItem key={estado} value={estado} className="text-[13px]">
                  {obtenerLabelEstado(estado)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={handleActualizar}
            disabled={isPending || sinCambios}
            className="w-full h-10 rounded-sm text-[11px] uppercase tracking-[0.12em] font-bold"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                Actualizando...
              </>
            ) : (
              "Actualizar estado"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
