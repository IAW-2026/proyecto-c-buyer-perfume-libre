"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DireccionDb } from "@/schema/direccion.schema";
import { eliminarDireccion } from "@/actions/direcciones";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "../../ui/radio-group";
import {
  ArrowRight,
  MapPin,
  PencilLine,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import FormularioDireccion from "./FormularioDireccion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function DireccionesEnvioPanel({
  direcciones,
  items,
  directo,
  cantidad,
}: {
  direcciones: DireccionDb[];
  items?: string;
  directo?: string;
  cantidad?: number;
}) {
  const router = useRouter();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [direccionEditando, setDireccionEditando] =
    useState<DireccionDb | null>(null);
  const [direccionAEliminar, setDireccionAEliminar] =
    useState<DireccionDb | null>(null);
  const [isPending, startTransition] = useTransition();

  const [seleccionada, setSeleccionada] = useState<string>(
    direcciones[0]?.id ?? "",
  );

  const seleccionadoValido = direcciones.some((d) => d.id === seleccionada)
    ? seleccionada
    : (direcciones[0]?.id ?? "");

  const handleAbrirCrear = () => {
    setDireccionEditando(null);
    setModalAbierto(true);
  };

  const handleAbrirEditar = (dir: DireccionDb) => {
    setDireccionEditando(dir);
    setModalAbierto(true);
  };

  const handleConfirmarBorrado = () => {
    if (!direccionAEliminar) return;
    const id = direccionAEliminar.id;
    setDireccionAEliminar(null);

    startTransition(async () => {
      try {
        await eliminarDireccion(id);
        toast.success("Dirección eliminada.");
      } catch {
        toast.error("No se pudo eliminar la dirección.");
      }
    });
  };

  const handleContinuarCompra = () => {
    if (!seleccionadoValido) return;

    const queryParams = new URLSearchParams();
    queryParams.set("direccionId", seleccionadoValido);
    if (items) queryParams.set("items", items);
    if (directo) queryParams.set("directo", directo);
    if (directo === "true" && cantidad) {
      queryParams.set("cantidad", String(cantidad));
    }

    router.push(`/checkout/metodo-envio?${queryParams.toString()}`);
  };

  return (
    <section className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-foreground leading-[1.1] tracking-tight">
          Dirección de entrega
        </h1>
        <p className="text-[13px] sm:text-[14px] font-light text-muted-foreground mt-1.5">
          Selecciona un domicilio registrado o agrega una nueva ubicación.
        </p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
          {direcciones.length}{" "}
          {direcciones.length === 1
            ? "domicilio guardado"
            : "domicilios guardados"}
        </p>

        <ModalDireccionEnvio
          open={modalAbierto}
          onOpenChange={setModalAbierto}
          direccionEditando={direccionEditando}
          onAbrirCrear={handleAbrirCrear}
          onSuccess={(idCreado) => {
            if (idCreado) setSeleccionada(idCreado);
            setModalAbierto(false);
          }}
        />
      </div>

      <RadioGroup
        value={seleccionadoValido}
        onValueChange={setSeleccionada}
        className="space-y-3.5"
      >
        {direcciones.map((dir) => (
          <DireccionEnvioCard
            key={dir.id}
            dir={dir}
            seleccionado={seleccionadoValido === dir.id}
            estaPendiente={isPending}
            onEdit={handleAbrirEditar}
            onDelete={setDireccionAEliminar}
          />
        ))}
      </RadioGroup>

      <div className="border-t border-border/40 pt-6 mt-6">
        <Button
          disabled={!seleccionadoValido || isPending}
          onClick={handleContinuarCompra}
          className="w-full h-13 text-[12px] uppercase tracking-[0.16em] font-bold bg-foreground text-background hover:bg-foreground/90 rounded-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          Continuar compra
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <AlertDialog
        open={Boolean(direccionAEliminar)}
        onOpenChange={(open) => {
          if (!open) setDireccionAEliminar(null);
        }}
      >
        <AlertDialogContent className="rounded-sm border-border/60">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-xl font-normal">
              ¿Eliminar esta dirección?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {direccionAEliminar
                ? `Se quitará "${direccionAEliminar.calle} ${direccionAEliminar.altura}, ${direccionAEliminar.localidad}" de tus direcciones guardadas.`
                : "Se quitará este domicilio de tus direcciones guardadas."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-sm">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmarBorrado}
              className="rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ModalDireccionEnvio({
  open,
  onOpenChange,
  direccionEditando,
  onAbrirCrear,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  direccionEditando: DireccionDb | null;
  onAbrirCrear: () => void;
  onSuccess: (idCreado?: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Button
        type="button"
        variant="outline"
        onClick={onAbrirCrear}
        className="rounded-sm border-border/60 text-[11px] uppercase tracking-widest font-semibold text-foreground hover:bg-secondary/60 h-10 px-4 shadow-2xs transition-all cursor-pointer"
      >
        <Plus className="mr-1.5 h-3.5 w-3.5 text-accent" /> Nueva dirección
      </Button>

      <DialogContent className="w-full max-w-2xl! rounded-sm border-border/60 bg-card p-6 md:p-7">
        <DialogHeader className="border-b border-border/40 pb-4 mb-2">
          <DialogTitle className="font-serif text-[24px] font-normal text-foreground tracking-tight">
            {direccionEditando
              ? "Modificar dirección"
              : "Nueva dirección de envío"}
          </DialogTitle>
        </DialogHeader>
        <FormularioDireccion
          enModal
          direccionAEditar={direccionEditando}
          onCancel={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  );
}

function DireccionEnvioCard({
  dir,
  seleccionado,
  estaPendiente,
  onEdit,
  onDelete,
}: {
  dir: DireccionDb;
  seleccionado: boolean;
  estaPendiente: boolean;
  onEdit: (dir: DireccionDb) => void;
  onDelete: (dir: DireccionDb) => void;
}) {
  return (
    <Card
      className={cn(
        "rounded-sm transition-all duration-200 shadow-2xs overflow-hidden border py-0 gap-0",
        seleccionado
          ? "border-accent bg-accent/5 ring-1 ring-accent/25"
          : "border-border/60 hover:border-accent/40 bg-card hover:bg-secondary/10",
      )}
    >
      <CardContent className="flex items-center gap-4 p-5 md:px-6">
        <label className="flex min-w-0 grow cursor-pointer items-start gap-4">
          <RadioGroupItem
            value={dir.id}
            id={dir.id}
            className="mt-1 border-border/80 focus-visible:ring-accent data-[state=checked]:border-accent data-[state=checked]:text-accent"
          />

          <div className="min-w-0 space-y-2 flex-1 text-left">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-serif text-[18px] font-normal text-foreground leading-none">
                {dir.nombreDestinatario}
              </span>
              {seleccionado && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  Seleccionada
                </span>
              )}
            </div>

            <div className="space-y-1 text-[13px] font-light text-muted-foreground leading-relaxed">
              <p className="flex items-start gap-2 text-foreground/90 font-medium">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="wrap-break-word min-w-0">
                  {dir.calle} {dir.altura}
                  {dir.pisoDepto && (
                    <>
                      <span className="hidden sm:inline"> · </span>
                      <span className="block sm:inline font-normal text-foreground/80">
                        {dir.pisoDepto}
                      </span>
                    </>
                  )}
                </span>
              </p>
              <p className="pl-5.5">
                <span>
                  {dir.localidad}, {dir.provincia}
                </span>
                <span className="hidden sm:inline mx-1.5 text-border/80">·</span>
                <span className="block sm:inline tabular-nums">
                  CP {dir.codigoPostal}
                </span>
              </p>
              <p className="flex items-center gap-2 text-[12px] text-muted-foreground/90 pt-0.5">
                <Phone className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span className="tabular-nums">{dir.telefono}</span>
              </p>
            </div>
          </div>
        </label>

        <div className="flex shrink-0 gap-1 border-l border-border/40 pl-2 sm:pl-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Editar dirección"
            className="text-muted-foreground/70 hover:text-foreground hover:bg-secondary/60 h-8 w-8 transition-colors cursor-pointer"
            onClick={() => onEdit(dir)}
          >
            <PencilLine className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Eliminar dirección"
            className="text-muted-foreground/70 hover:text-destructive hover:bg-destructive/10 h-8 w-8 transition-colors cursor-pointer"
            disabled={estaPendiente}
            onClick={() => onDelete(dir)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
