import { Truck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DireccionDb } from "@/schema/direccion.schema";

export default function DetallesEnvio({
  operadorEnvio,
  servicioEnvio,
  direccion,
}: {
  operadorEnvio: string;
  servicioEnvio: string;
  direccion: DireccionDb;
}) {
  return (
    <Card className="rounded-sm border-border/60 shadow-sm overflow-hidden bg-card py-0 gap-0">
      <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5 sm:px-6">
        <CardTitle className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest flex items-center gap-2.5 text-foreground">
          <Truck className="w-4 h-4 text-accent" />
          Datos de entrega
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:justify-between gap-6">
          <div className="space-y-1 text-left">
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-bold mb-2">
              Método de envío
            </p>
            <p className="font-serif text-[17px] sm:text-[19px] font-normal text-foreground leading-none">
              {operadorEnvio}
            </p>
            <p className="text-[12px] sm:text-[13px] font-light text-muted-foreground mt-1.5">
              Servicio {servicioEnvio}
            </p>
          </div>

          <div className="space-y-1 text-left md:text-right">
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-bold mb-2 md:text-right">
              Domicilio de destino
            </p>
            <p className="font-serif text-[17px] sm:text-[19px] font-normal text-foreground leading-none">
              {direccion.calle} {direccion.altura}
              {direccion.pisoDepto && ` · ${direccion.pisoDepto}`}
            </p>
            <p className="text-[12px] sm:text-[13px] font-light text-muted-foreground mt-1.5">
              {direccion.localidad}, {direccion.provincia}{" "}
              <span className="mx-1 text-border/80">·</span>{" "}
              <span className="tabular-nums">CP {direccion.codigoPostal}</span>
            </p>
            <p className="text-[11px] sm:text-[12px] font-medium text-foreground/80 pt-1.5 tracking-wide">
              Recibe: {direccion.nombreDestinatario}{" "}
              <span className="mx-1 text-border/80">·</span>{" "}
              <span className="tabular-nums">{direccion.telefono}</span>
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
