import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ShieldCheck, Truck } from "lucide-react";
import { obtenerPerfumeMasComprado } from "@/lib/api";
import { formatearPrecio, generarUrl } from "@/lib/utils";

const IMAGEN_HERO_FALLBACK =
  "https://images.unsplash.com/photo-1458538977777-0549b2370168?q=80&w=1174&auto=format&fit=crop";

export default async function HeroBanner() {
  const destacado = await obtenerPerfumeMasComprado();

  return (
    <section className="relative left-1/2 right-1/2 mb-6 md:mb-8 w-screen -translate-x-1/2 overflow-hidden bg-[#15100c] border-b border-border/20">
      <div
        className="pointer-events-none absolute -top-24 left-1/3 h-96 w-96 rounded-full blur-[110px] opacity-40"
        style={{
          background:
            "radial-gradient(circle, rgba(201,169,110,0.45) 0%, transparent 70%)",
        }}
      />

      <div className="container mx-auto px-4 md:px-8 py-8 sm:py-10 md:py-14 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <p className="mb-2.5 sm:mb-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.18em] sm:tracking-[0.2em] text-accent">
              Perfumería de autor y diseñador
            </p>

            <h1 className="mb-3 sm:mb-4 font-serif text-[clamp(30px,4.5vw,52px)] font-normal leading-[1.08] tracking-tight text-[#FAF8F4]">
              Descubre tu firma{" "}
              <em className="font-serif font-normal italic text-accent">
                olfativa
              </em>
            </h1>

            <p className="max-w-xl text-[14px] md:text-[16px] font-light leading-relaxed text-[#FAF8F4]/75 mb-5 sm:mb-7">
              Más de 200 vendedores verificados. Explora, compara reseñas reales
              y encuentra tu perfume ideal con compra protegida y envíos a todo
              el país.
            </p>

            <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 mb-5 sm:mb-7">
              <a
                href="#catalogo"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-sm bg-accent text-[#15100c] text-[12px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-colors"
              >
                Explorar catálogo
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/?genero=Mujer"
                className="inline-flex items-center justify-center h-11 px-4 sm:px-5 rounded-sm border border-[#FAF8F4]/25 text-[#FAF8F4] text-[11px] sm:text-[12px] font-medium uppercase tracking-widest hover:border-accent hover:text-accent transition-colors"
              >
                Para Mujer
              </Link>
              <Link
                href="/?genero=Hombre"
                className="inline-flex items-center justify-center h-11 px-4 sm:px-5 rounded-sm border border-[#FAF8F4]/25 text-[#FAF8F4] text-[11px] sm:text-[12px] font-medium uppercase tracking-widest hover:border-accent hover:text-accent transition-colors"
              >
                Para Hombre
              </Link>
            </div>

            {destacado && (
              <Link
                href={`/producto/${generarUrl(destacado.nombre, destacado.id)}`}
                className="lg:hidden w-full mb-5 rounded-sm border border-[#FAF8F4]/15 bg-[#FAF8F4]/6 p-2.5 flex items-center gap-3 hover:border-accent/50 transition-colors"
              >
                <div className="relative h-14 w-14 shrink-0 rounded-sm overflow-hidden bg-[#FAF8F4]/10 border border-[#FAF8F4]/10">
                  <Image
                    src={destacado.imagenUrl}
                    alt={`${destacado.nombre} — ${destacado.marca}`}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] uppercase tracking-[0.15em] text-accent font-semibold truncate">
                    {destacado.esMasVendido ? "Más comprado" : "Destacado"} ·{" "}
                    {destacado.marca}
                  </p>
                  <p className="font-serif text-[15px] text-[#FAF8F4] leading-snug truncate mt-0.5">
                    {destacado.nombre}
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-[#FAF8F4]/95 pr-1">
                  {formatearPrecio(destacado.precio)}
                  <ArrowRight className="h-3.5 w-3.5 text-accent" />
                </span>
              </Link>
            )}

            <div className="w-full sm:w-auto border-t border-[#FAF8F4]/10 pt-4 sm:border-t-0 sm:pt-0 flex flex-wrap items-center justify-between sm:justify-start gap-x-4 sm:gap-x-6 gap-y-2 text-[11px] sm:text-[12px] text-[#FAF8F4]/70 sm:text-[#FAF8F4]/65">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                Pago protegido
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-accent" />
                Envíos en 24/48h
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-accent" />
                Perfumes originales
              </span>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5">
            {destacado ? (
              <Link
                href={`/producto/${generarUrl(destacado.nombre, destacado.id)}`}
                className="group relative block mx-auto max-w-sm aspect-4/3 rounded-sm overflow-hidden border border-[#FAF8F4]/15 bg-[#FAF8F4]/5 shadow-2xl"
              >
                <Image
                  src={destacado.imagenUrl}
                  alt={`${destacado.nombre} — ${destacado.marca}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 0px, 384px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#15100c]/90 via-[#15100c]/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-[#FAF8F4]">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-accent font-semibold truncate">
                      {destacado.esMasVendido ? "Más comprado" : "Destacado"} ·{" "}
                      {destacado.marca}
                    </p>
                    <p className="font-serif text-[18px] leading-tight line-clamp-1 mt-0.5">
                      {destacado.nombre}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-semibold tabular-nums text-[#FAF8F4]/95">
                    {formatearPrecio(destacado.precio)}
                    <ArrowRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ) : (
              <div className="relative mx-auto max-w-md aspect-4/3 rounded-sm overflow-hidden border border-[#FAF8F4]/15 shadow-2xl">
                <Image
                  src={IMAGEN_HERO_FALLBACK}
                  alt="Colección de fragancias exclusivas en Perfume Libre"
                  fill
                  priority
                  sizes="(max-width: 1024px) 0px, 420px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#15100c]/80 via-transparent to-transparent" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
