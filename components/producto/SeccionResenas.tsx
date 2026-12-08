import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { obtenerResumenYResenas } from "@/lib/services/resumen-ia";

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

  const promedioCalificacion = (
    resenas.reduce((acc, r) => acc + r.rating, 0) / resenas.length
  ).toFixed(1);

  const resenasConComentario = resenas.filter(
    (r) => r.comentario.trim().length > 0,
  );

  return (
    <div className="mt-14 lg:mt-16 pt-12 border-t border-border/50 flex justify-center">
      <section className="w-full max-w-4xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/50 pb-5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              Comunidad Perfume Libre
            </span>
            <h2 className="mt-1 font-serif text-[26px] md:text-[32px] font-normal text-foreground tracking-tight">
              Opiniones de los compradores
            </h2>
          </div>

          <div className="flex items-center gap-3 rounded-sm border border-border/60 bg-card px-4 py-2.5 shadow-xs">
            <span className="font-serif text-[28px] leading-none text-foreground">
              {promedioCalificacion}
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex text-accent">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(Number(promedioCalificacion))
                        ? "fill-current"
                        : "text-border"
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-muted-foreground">
                {resenas.length}{" "}
                {resenas.length === 1 ? "calificación" : "calificaciones"}
              </span>
            </div>
          </div>
        </div>

        {/* Bloque IA */}
        {resumenIA ? (
          <Card className="bg-card border-accent/30 shadow-sm relative overflow-hidden rounded-sm py-0 gap-0">
            <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
            <CardHeader className="bg-secondary/25 border-b border-border/40 py-4 px-5 md:px-6">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-[11px] uppercase tracking-[0.14em] font-bold flex items-center gap-2 text-foreground">
                  <Sparkles className="h-4 w-4 text-accent" />
                  Resumen generado por IA
                </CardTitle>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                  {resumenIA.resenasProcesadas} reseñas analizadas
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-1.5">
                  <Star className="h-3 w-3 text-accent" /> Sobre el perfume
                </p>
                <p className="text-[14px] text-foreground/90 font-light leading-relaxed">
                  {resumenIA.resumenProducto}
                </p>
              </div>
              <div className="space-y-1.5 md:border-l md:border-border/50 md:pl-6">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-1.5">
                  <Package className="h-3 w-3 text-accent" /> Sobre el vendedor
                </p>
                <p className="text-[14px] text-foreground/90 font-light leading-relaxed">
                  {resumenIA.resumenVendedor}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="p-4 rounded-sm border border-border/60 bg-secondary/20 flex items-center gap-3">
            <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            <p className="text-[12px] text-muted-foreground">
              El análisis inteligente de IA se encuentra en procesamiento y
              estará disponible a la brevedad.
            </p>
          </div>
        )}

        {/* Comentarios escritos (excluyendo los vacíos) */}
        {resenasConComentario.length > 0 ? (
          <div className="space-y-4 pt-2">
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-bold text-foreground">
              Comentarios recientes ({resenasConComentario.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resenasConComentario.map((resena) => (
                <article
                  key={resena.id}
                  className="p-5 rounded-sm border border-border/60 bg-card shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex flex-col">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground">
                          <CheckCircle2 className="h-3 w-3 text-accent" />
                          Compra verificada
                        </span>
                        <time
                          dateTime={resena.fecha}
                          className="text-[10px] uppercase tracking-wider text-muted-foreground"
                        >
                          {format(new Date(resena.fecha), "d MMM, yyyy", {
                            locale: es,
                          })}
                        </time>
                      </div>
                    </div>

                    <div className="flex text-accent shrink-0 pt-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < resena.rating ? "fill-current" : "text-border"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-[13.5px] text-foreground/85 font-light leading-relaxed">
                    &ldquo;{resena.comentario.trim()}&rdquo;
                  </p>
                </article>
              ))}
            </div>
          </div>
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
