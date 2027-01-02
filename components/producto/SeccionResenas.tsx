import {
  Clock,
  MessageCircle,
  Package,
  Sparkles,
  Star,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { obtenerResumenYResenas } from "@/lib/services/resumen-ia";
import ListaComentariosResenas from "./ListaComentariosResenas";

export default async function SeccionResenas({
  productoId,
}: {
  productoId: string;
}) {
  const { resumenIA, resenasCrudas: resenas } =
    await obtenerResumenYResenas(productoId);

  if (!resenas || resenas.length === 0) {
    return (
      <div className="mt-14 lg:mt-16 pt-12 border-t border-border/50 flex justify-center">
        <section className="w-full max-w-4xl rounded-sm border border-border/60 bg-card/60 px-6 py-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center mx-auto text-muted-foreground">
            <MessageCircle className="h-5 w-5" />
          </div>
          <h2 className="font-serif text-[22px] md:text-[26px] text-foreground">
            Aún no hay opiniones sobre este perfume
          </h2>
          <p className="text-[13px] text-muted-foreground max-w-md mx-auto leading-relaxed font-light">
            Sé el primero en dejar una reseña al recibir tu pedido para ayudar a
            otros miembros de la comunidad.
          </p>
        </section>
      </div>
    );
  }

  const totalCalificaciones = resenas.length;
  const promedioNumero =
    resenas.reduce((acc, r) => acc + r.rating, 0) / totalCalificaciones;
  const promedioCalificacion = promedioNumero.toFixed(1);

  const distribucionEstrellas = [5, 4, 3, 2, 1].map((estrella) => {
    const cantidad = resenas.filter((r) => r.rating === estrella).length;
    const porcentaje = Math.round((cantidad / totalCalificaciones) * 100);
    return { estrella, cantidad, porcentaje };
  });

  const resenasConComentario = resenas.filter(
    (r) => r.comentario.trim().length > 0,
  );

  return (
    <div className="mt-14 lg:mt-16 pt-12 border-t border-border/50 flex justify-center">
      <section className="w-full max-w-4xl space-y-10">
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
            Comunidad Perfume Libre
          </span>
          <h2 className="font-serif text-[26px] md:text-[32px] font-normal text-foreground tracking-tight">
            Opiniones de los compradores
          </h2>
        </div>

        {/* Resumen cuantitativo + Síntesis IA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 rounded-sm border border-border/60 bg-card p-6 flex flex-col justify-between gap-5 shadow-2xs">
            <div className="flex items-center gap-4">
              <span className="font-serif text-[44px] leading-none text-foreground tabular-nums">
                {promedioCalificacion}
              </span>
              <div className="space-y-1">
                <div className="flex text-accent">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(promedioNumero)
                          ? "fill-current"
                          : "text-border"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[12px] text-muted-foreground">
                  Basado en{" "}
                  <span className="font-semibold text-foreground">
                    {totalCalificaciones}
                  </span>{" "}
                  {totalCalificaciones === 1 ? "opinión" : "opiniones"}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border/40">
              {distribucionEstrellas.map(
                ({ estrella, cantidad, porcentaje }) => (
                  <div
                    key={estrella}
                    className="flex items-center gap-2.5 text-[11px]"
                  >
                    <span className="w-6 font-medium text-muted-foreground tabular-nums">
                      {estrella}★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-muted-foreground tabular-nums">
                      {cantidad}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex">
            {resumenIA ? (
              <Card className="w-full bg-card border-accent/30 shadow-2xs relative overflow-hidden rounded-sm py-0 gap-0 flex flex-col">
                <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
                <CardHeader className="bg-secondary/25 border-b border-border/40 py-3.5 px-5">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-[11px] uppercase tracking-[0.14em] font-bold flex items-center gap-2 text-foreground">
                      <Sparkles className="h-4 w-4 text-accent" />
                      Resumen generado por IA
                    </CardTitle>
                    <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                      {resumenIA.resenasProcesadas} analizadas
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-5 flex-1 flex flex-col justify-center gap-5">
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-1.5">
                      <Star className="h-3 w-3 text-accent" /> Sobre el perfume
                    </p>
                    <p className="text-[14px] text-foreground/90 font-light leading-relaxed">
                      {resumenIA.resumenProducto}
                    </p>
                  </div>
                  <div className="space-y-1.5 pt-4 border-t border-border/40">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-1.5">
                      <Package className="h-3 w-3 text-accent" /> Sobre el
                      vendedor
                    </p>
                    <p className="text-[14px] text-foreground/90 font-light leading-relaxed">
                      {resumenIA.resumenVendedor}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="w-full p-6 rounded-sm border border-border/60 bg-secondary/20 flex items-center gap-3">
                <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-[13px] text-muted-foreground font-light">
                  El análisis inteligente de IA se encuentra en procesamiento y
                  estará disponible a la brevedad.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Comentarios escritos (excluyendo vacíos) */}
        {resenasConComentario.length > 0 ? (
          <ListaComentariosResenas
            comentarios={resenasConComentario.map((r) => ({
              id: r.id,
              rating: r.rating,
              comentario: r.comentario,
              fecha: r.fecha,
            }))}
          />
        ) : (
          <p className="text-[12px] text-muted-foreground italic text-center pt-2">
            Las calificaciones recibidas hasta el momento son únicamente
            puntuaciones con estrellas, sin comentarios escritos.
          </p>
        )}
      </section>
    </div>
  );
}
