"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MapPin, User } from "lucide-react";
import { DireccionDb, DireccionSchema } from "@/schema/direccion.schema";
import { agregarDireccion, editarDireccion } from "@/actions/direcciones";
import { Button } from "@/components/ui/button";
import CampoFormulario from "./CampoFormulario";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import z from "zod";

type FormValues = z.infer<typeof DireccionSchema>;

export default function FormularioDireccion({
  onSuccess,
  onCancel,
  direccionAEditar,
  enModal = false,
}: {
  onSuccess: (idDireccion?: string) => void;
  onCancel?: () => void;
  direccionAEditar?: DireccionDb | null;
  enModal?: boolean;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(DireccionSchema),
    defaultValues: direccionAEditar
      ? {
          nombreDestinatario: direccionAEditar.nombreDestinatario,
          calle: direccionAEditar.calle,
          altura: direccionAEditar.altura,
          pisoDepto: direccionAEditar.pisoDepto || "",
          codigoPostal: direccionAEditar.codigoPostal,
          localidad: direccionAEditar.localidad,
          provincia: direccionAEditar.provincia,
          telefono: direccionAEditar.telefono,
        }
      : {
          nombreDestinatario: "",
          calle: "",
          altura: "",
          pisoDepto: "",
          codigoPostal: "",
          localidad: "",
          provincia: "",
          telefono: "",
        },
  });

  const handleSubmit = async (data: FormValues) => {
    try {
      let idGuardado;
      if (direccionAEditar) {
        await editarDireccion(direccionAEditar.id, data);
        toast.success("Dirección actualizada.");
      } else {
        idGuardado = await agregarDireccion(data);
        toast.success("Dirección guardada.");
      }
      onSuccess(idGuardado);
      form.reset();
    } catch {
      toast.error("Ocurrió un error al guardar la dirección.");
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className={cn("flex flex-col", enModal && "max-h-[75vh]")}
    >
      <div
        className={cn(
          "space-y-5",
          enModal &&
            "flex-1 overflow-y-auto pr-2 max-h-[calc(75vh-110px)] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full"
        )}
      >
        {/* SECCIÓN 1: DESTINATARIO */}
        <div className="rounded-sm border border-border/50 bg-secondary/15 p-5">
          <div className="flex items-center gap-2 text-foreground">
            <User className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]">
              Datos del destinatario
            </p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <CampoFormulario
              nombre="nombreDestinatario"
              texto="Nombre completo de quien recibe"
              ejemplo="Ej: Juan Pérez"
              control={form.control}
            />
            <CampoFormulario
              nombre="telefono"
              texto="Teléfono de contacto (Móvil)"
              ejemplo="Ej: 291456789"
              control={form.control}
              inputProps={{ type: "tel" }}
            />
          </div>
        </div>

        {/* SECCIÓN 2: DOMICILIO */}
        <div className="rounded-sm border border-border/50 bg-card p-5">
          <div className="flex items-center gap-2 text-foreground">
            <MapPin className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]">
              Domicilio de entrega
            </p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-6">
            <CampoFormulario
              nombre="calle"
              texto="Calle"
              ejemplo="Av. San Martín"
              control={form.control}
              className="sm:col-span-4"
            />
            <CampoFormulario
              nombre="altura"
              texto="Altura / Número"
              ejemplo="1234"
              control={form.control}
              className="sm:col-span-2"
            />
            <CampoFormulario
              nombre="pisoDepto"
              texto="Piso / Depto (Opcional)"
              ejemplo="Piso 3, Depto B"
              control={form.control}
              className="sm:col-span-3"
            />
            <CampoFormulario
              nombre="codigoPostal"
              texto="Código Postal"
              ejemplo="8000"
              control={form.control}
              className="sm:col-span-3"
            />
            <CampoFormulario
              nombre="localidad"
              texto="Localidad / Ciudad"
              ejemplo="Bahía Blanca"
              control={form.control}
              className="sm:col-span-3"
            />
            <CampoFormulario
              nombre="provincia"
              texto="Provincia"
              ejemplo="Buenos Aires"
              control={form.control}
              className="sm:col-span-3"
            />
          </div>
        </div>
      </div>

      {/* FOOTER DEL FORMULARIO */}
      <div className="flex flex-col gap-4 border-t border-border/40 pt-5 mt-5 sm:flex-row sm:items-center sm:justify-between bg-card">
        <p className="text-[12px] font-light text-muted-foreground max-w-xs leading-relaxed">
          Verifica los datos para evitar demoras en la entrega.
        </p>

        <div className="flex items-center gap-3 self-stretch sm:self-auto justify-end">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={form.formState.isSubmitting}
              className="h-11 px-5 text-[11px] uppercase tracking-wider font-semibold rounded-sm border-border/60"
            >
              Cancelar
            </Button>
          )}
          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="min-w-44 h-11 px-6 text-[11px] uppercase tracking-widest font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all shadow-sm cursor-pointer"
          >
            {form.formState.isSubmitting && (
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
            )}
            {form.formState.isSubmitting
              ? "Guardando..."
              : direccionAEditar
                ? "Guardar cambios"
                : "Guardar dirección"}
          </Button>
        </div>
      </div>
    </form>
  );
}
