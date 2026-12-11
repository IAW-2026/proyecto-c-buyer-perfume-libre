"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MapPin } from "lucide-react";
import FormularioDireccion from "./FormularioDireccion";
import { useRouter } from "next/navigation";

export default function CardFormulario({
  items,
  directo,
  cantidad,
}: {
  items?: string;
  directo?: string;
  cantidad?: number;
}) {
  const router = useRouter();

  const handleGuardadoExitoso = (idDireccion?: string) => {
    if (idDireccion) {
      const queryParams = new URLSearchParams();
      queryParams.set("direccionId", idDireccion);
      if (items) queryParams.set("items", items);
      if (directo) queryParams.set("directo", directo);
      if (directo === "true" && cantidad) {
        queryParams.set("cantidad", String(cantidad));
      }

      router.push(`/checkout/metodo-envio?${queryParams.toString()}`);
    } else {
      router.push("/checkout/envio");
    }
  };

  return (
    <Card className="overflow-hidden rounded-sm border-border/60 bg-card shadow-sm py-0 gap-0">
      <div className="border-b border-border/40 bg-secondary/30 px-6 py-5 md:px-7">
        <div className="mb-1.5 flex items-center gap-2 text-accent">
          <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
            Nuevo domicilio
          </span>
        </div>

        <h2 className="font-serif text-[22px] md:text-[26px] font-normal text-foreground leading-tight tracking-tight">
          ¿Dónde enviamos tu compra?
        </h2>
        <p className="mt-1.5 text-[13px] font-light text-muted-foreground leading-relaxed">
          Completa los datos de entrega para continuar hacia las opciones de
          envío.
        </p>
      </div>

      <CardContent className="p-6 md:p-7">
        <FormularioDireccion
          direccionAEditar={null}
          onSuccess={handleGuardadoExitoso}
        />
      </CardContent>
    </Card>
  );
}
