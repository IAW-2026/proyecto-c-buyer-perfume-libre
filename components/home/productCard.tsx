import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { formatearPrecio, generarUrl } from "@/lib/utils";
import { PerfumeCard } from "@/schema/perfume.schema";
import CalificacionEstrellas from "../calificacionEstrellas";
import { ArrowUpRight, Star } from "lucide-react";

interface ProductCardProps extends PerfumeCard {
  prioridad?: boolean;
}

export default function ProductCard({
  id,
  nombre,
  marca,
  precio,
  tamaño,
  imagenUrl,
  calificacion,
  prioridad = false,
}: ProductCardProps) {
  const slug = generarUrl(nombre, id);
  const urlDetalle = `/producto/${slug}`;

  return (
    <Link href={urlDetalle} className="block h-full outline-none group">
      <Card className="flex h-full w-full flex-col overflow-hidden border border-border/70 bg-card p-0 rounded-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-[0_14px_38px_rgba(28,21,16,0.1)]">
        <ProductCardImagen
          imagenUrl={imagenUrl}
          nombre={nombre}
          tamano={tamaño}
          calificacion={calificacion}
          prioridad={prioridad}
        />

        <ProductCardContenido
          id={id}
          marca={marca}
          nombre={nombre}
          tamaño={tamaño}
          precio={precio}
          calificacion={calificacion}
        />
      </Card>
    </Link>
  );
}

function ProductCardImagen({
  imagenUrl,
  nombre,
  tamano,
  calificacion,
  prioridad = false,
}: {
  imagenUrl: string;
  nombre: string;
  tamano: number;
  calificacion: number;
  prioridad?: boolean;
}) {
  return (
    <div className="relative aspect-4/5 overflow-hidden bg-secondary/50 border-b border-border/40">
      <Image
        src={imagenUrl}
        alt={`Perfume ${nombre}`}
        fill
        priority={prioridad}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-sm bg-background/90 backdrop-blur-xs border border-border/60 text-[10px] font-semibold uppercase tracking-wider text-foreground">
        {tamano} ml
      </span>

      {calificacion > 0 && (
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#15100c]/85 backdrop-blur-xs text-[10px] font-semibold text-[#FAF8F4]">
          <Star className="h-2.5 w-2.5 fill-accent text-accent" />
          {calificacion.toFixed(1)}
        </span>
      )}
    </div>
  );
}

function ProductCardContenido({
  marca,
  nombre,
  precio,
  calificacion,
}: Pick<
  PerfumeCard,
  "id" | "marca" | "nombre" | "tamaño" | "precio" | "calificacion"
>) {
  return (
    <CardContent className="flex flex-1 flex-col p-4 sm:p-4.5">
      <span className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#85642f] dark:text-accent truncate">
        {marca}
      </span>

      <h3 className="mb-2 font-serif text-[17px] font-normal leading-[1.3] tracking-[-0.01em] text-foreground line-clamp-2 min-h-[2.6em] group-hover:text-foreground/90">
        {nombre}
      </h3>

      <div className="mb-3 flex items-center gap-1.5">
        <CalificacionEstrellas rating={calificacion} />
        {calificacion === 0 && (
          <span className="text-[11px] text-muted-foreground/70">
            Sin reseñas
          </span>
        )}
      </div>

      <div className="mt-auto pt-3 border-t border-border/40 flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[18px] font-semibold tracking-[-0.02em] tabular-nums text-foreground">
            {formatearPrecio(precio)}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors">
          Ver
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </CardContent>
  );
}
