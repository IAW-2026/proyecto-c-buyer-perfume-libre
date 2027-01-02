import { CheckCircle2, ShieldCheck } from "lucide-react";
import CardPrimerFormulario from "./CardPrimerFormulario";

export default function PrimeraDireccionPantalla({
  items,
  directo,
  cantidad,
}: {
  items?: string;
  directo?: string;
  cantidad?: number;
}) {
  return (
    <section className="mx-auto max-w-6xl py-2 md:py-4 space-y-6">
      <div>
        <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-foreground leading-[1.1] tracking-tight">
          Dirección de envío
        </h1>
        <p className="text-[13px] sm:text-[14px] font-light text-muted-foreground mt-1.5">
          Ingresa tu domicilio para calcular las opciones de entrega.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] items-start">
        <CardPrimerFormulario
          items={items}
          directo={directo}
          cantidad={cantidad}
        />
        <ColumnaAyuda />
      </div>
    </section>
  );
}

function ColumnaAyuda() {
  return (
    <div className="space-y-5 rounded-sm border border-border/60 bg-secondary/20 p-6">
      <div className="flex items-center gap-3 border-b border-border/40 pb-4">
        <div className="rounded-sm bg-accent/15 border border-accent/25 p-2.5 text-accent">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-[11px] uppercase tracking-[0.14em] font-bold text-foreground">
            Datos requeridos
          </h3>
          <p className="text-[12px] text-muted-foreground mt-0.5 font-light">
            Información mínima para asegurar tu entrega.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {[
          "Nombre de quien recibe el paquete",
          "Calle, altura y datos del departamento",
          "Localidad, provincia y código postal",
          "Teléfono de contacto para la mensajería",
        ].map((item) => (
          <div
            key={item}
            className="flex items-start gap-3 rounded-sm border border-border/40 bg-card px-4 py-3 shadow-2xs"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <p className="text-[13px] font-light text-muted-foreground leading-relaxed">
              {item}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-sm border border-dashed border-accent/35 bg-accent/5 p-4 text-[12px] font-light leading-relaxed text-muted-foreground">
        Esta dirección quedará guardada de forma segura en tu cuenta para
        agilizar próximas compras.
      </div>
    </div>
  );
}
