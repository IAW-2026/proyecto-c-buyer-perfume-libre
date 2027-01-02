import { LucideIcon, Truck } from "lucide-react";

export default function InfoOperacion({
  pasoActual,
  accion,
  informacion,
  esTituloPrincipal = true,
  Icono = Truck,
}: {
  pasoActual: string;
  accion: string;
  informacion: string;
  esTituloPrincipal?: boolean;
  Icono?: LucideIcon;
}) {
  const HeadingTag = esTituloPrincipal ? "h1" : "h2";

  return (
    <div className="flex flex-col gap-3 rounded-sm border border-border/60 bg-card px-5 py-5 md:px-6 md:py-5 shadow-2xs md:flex-row md:items-center md:justify-between">
      <div className="max-w-2xl space-y-1.5">
        <div className="flex items-center gap-2 text-accent">
          <Icono className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
            {pasoActual}
          </span>
        </div>
        <HeadingTag
          className={
            esTituloPrincipal
              ? "font-serif text-[26px] md:text-[32px] font-normal text-foreground tracking-tight leading-tight"
              : "font-serif text-[22px] font-normal text-foreground tracking-tight leading-tight"
          }
        >
          {accion}
        </HeadingTag>
        <p className="text-[13px] font-light text-muted-foreground leading-relaxed">
          {informacion}
        </p>
      </div>
    </div>
  );
}
