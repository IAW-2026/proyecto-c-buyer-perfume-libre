"use client";

import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CheckCircle2, ChevronDown, Star } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ComentarioItem {
  id: string;
  rating: number;
  comentario: string;
  fecha: string;
}

const LIMITE_INICIAL = 6;

export default function ListaComentariosResenas({
  comentarios,
}: {
  comentarios: ComentarioItem[];
}) {
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const visibles = mostrarTodos
    ? comentarios
    : comentarios.slice(0, LIMITE_INICIAL);
  const restantes = comentarios.length - LIMITE_INICIAL;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <h3 className="text-[11px] uppercase tracking-[0.14em] font-bold text-foreground">
          Reseñas escritas ({comentarios.length})
        </h3>
      </div>

      <div className="divide-y divide-border/50">
        {visibles.map((resena) => (
          <article
            key={resena.id}
            className="py-5 first:pt-3 flex flex-col sm:flex-row gap-3 sm:gap-8"
          >
            <div className="sm:w-44 shrink-0 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="flex text-accent">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < resena.rating ? "fill-current" : "text-border"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[12px] font-semibold text-foreground tabular-nums">
                  {resena.rating}.0
                </span>
              </div>

              <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-0.5 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                  <CheckCircle2 className="h-3 w-3 text-accent shrink-0" />
                  Compra verificada
                </span>
                <time dateTime={resena.fecha}>
                  {format(new Date(resena.fecha), "d 'de' MMM, yyyy", {
                    locale: es,
                  })}
                </time>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[14px] text-foreground/90 font-light leading-[1.7]">
                {resena.comentario.trim()}
              </p>
            </div>
          </article>
        ))}
      </div>

      {restantes > 0 && !mostrarTodos && (
        <div className="pt-2 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMostrarTodos(true)}
            className="h-9 px-5 rounded-sm text-[11px] uppercase tracking-wider font-semibold"
          >
            Ver {restantes} {restantes === 1 ? "opinión más" : "opiniones más"}
            <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
