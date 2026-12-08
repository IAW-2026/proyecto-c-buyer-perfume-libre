import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { Metadata } from "next";
import Image from "next/image";
import CalificacionEstrellas from "@/components/calificacionEstrellas";
import { formatearPrecio, generarUrl } from "@/lib/utils";
import { notFound, redirect } from "next/navigation";
import { obtenerDetallePerfume } from "@/lib/api";
import { Perfume } from "@/schema/perfume.schema";
import { productoEstaEnFavoritos } from "@/actions/favoritos";
import { BotonFavorito } from "@/components/favoritos/BotonFavorito";
import { auth } from "@clerk/nextjs/server";
import ProductActionsClient from "@/components/producto/ProductActionsClient";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import SeccionResenas from "@/components/producto/SeccionResenas";
import { SeccionResenasSkeleton } from "@/components/producto/SeccionResenasSkeleton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: slugCompleto } = await params;
  const idReal = extraerIdDeSlug(slugCompleto);

  if (!idReal) {
    return {
      title: "Producto no encontrado",
    };
  }

  try {
    const producto = await obtenerDetallePerfume(idReal);

    return {
      title: `${producto.nombre} - Perfume Libre`,
      description: `Información detallada del perfume ${producto.nombre}`,
    };
  } catch {
    return {
      title: "Producto no encontrado",
    };
  }
}

export default async function ProductoDetalle({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: slugCompleto } = await params;
  const idReal = extraerIdDeSlug(slugCompleto);

  if (!idReal) {
    return notFound();
  }

  let producto: Perfume;
  try {
    producto = await obtenerDetallePerfume(idReal);
  } catch {
    return notFound();
  }

  const slug = generarUrl(producto.nombre, producto.id);

  if (slug != slugCompleto) {
    redirect(`/producto/${slug}`);
  }

  const { userId } = await auth();

  let estaEnFavoritos = false;

  if (userId && idReal) {
    const favRes = await productoEstaEnFavoritos({ productoId: idReal });
    estaEnFavoritos = favRes.success ? favRes.data : false;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 lg:py-12 max-w-6xl">
        <nav className="mb-6 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <Link href="/" className="hover:text-accent transition-colors">
            Inicio
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{producto.marca}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <ProductImageGallery
            id={producto.id}
            imagenesGaleria={producto.imagenesUrl}
            nombre={producto.nombre}
            estaEnFavoritos={estaEnFavoritos}
          />
          <ProductInformation producto={producto} />
        </div>

        <ProductDescriptionBlock
          descripcion={
            producto.descripcion ||
            "Descubre las notas envolventes de esta fragancia exclusiva. Una composición pensada para destacar tu personalidad en cualquier ocasión."
          }
          tamano={`${producto.tamaño} ml`}
          genero={producto.genero}
          marca={producto.marca}
        />

        <Suspense fallback={<SeccionResenasSkeleton />}>
          <SeccionResenas productoId={producto.id} />
        </Suspense>
      </div>
    </div>
  );
}

function ProductImageGallery({
  id,
  imagenesGaleria,
  nombre,
  estaEnFavoritos,
}: {
  id: string;
  imagenesGaleria: string[];
  nombre: string;
  estaEnFavoritos: boolean;
}) {
  return (
    <div className="lg:col-span-6 relative bg-secondary rounded-sm overflow-hidden h-fit lg:sticky lg:top-24">
      <div className="absolute top-4 right-4 z-20">
        <BotonFavorito perfumeId={id} esFavoritoInicial={estaEnFavoritos} />
      </div>

      <Carousel className="w-full">
        <CarouselContent>
          {imagenesGaleria.map((img, index) => (
            <CarouselItem key={index}>
              <div className="relative aspect-3/4 w-full">
                <Image
                  src={img}
                  alt={nombre}
                  fill
                  className="object-cover"
                  priority={index === 0}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {imagenesGaleria.length > 1 && (
          <>
            <CarouselPrevious className="left-4 bg-background/90 hover:bg-background hover:text-accent border-none shadow-sm transition-all" />
            <CarouselNext className="right-4 bg-background/90 hover:bg-background hover:text-accent border-none shadow-sm transition-all" />
          </>
        )}
      </Carousel>
    </div>
  );
}

function ProductInformation({ producto }: { producto: Perfume }) {
  return (
    <div className="lg:col-span-6 flex flex-col pt-4 h-fit">
      <ProductEncabezado marca={producto.marca} nombre={producto.nombre} />

      <Suspense fallback={<Skeleton className="h-5 w-44 mt-3" />}>
        <ProductCalificacion calificacion={producto.calificacionProducto} />
      </Suspense>

      <ProductPrecio precio={producto.precio} />

      <Suspense fallback={<Skeleton className="h-4 w-36 my-4" />}>
        <InfoVendedor
          vendedor={producto.vendedor}
          calificacion={producto.calificacionVendedor}
        />
      </Suspense>

      <div className="mt-6 border-y border-border/60 py-5">
        <ProductDetalles
          tamano={`${producto.tamaño} ml`}
          genero={producto.genero}
        />
      </div>

      <div className="mt-8">
        <ProductActionsClient perfumeId={producto.id} />
      </div>
    </div>
  );
}

function ProductEncabezado({
  marca,
  nombre,
}: {
  marca: string;
  nombre: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] uppercase font-semibold tracking-[0.15em] text-muted-foreground">
        {marca}
      </span>
      <h1 className="text-[clamp(28px,4vw,40px)] font-serif font-normal text-foreground leading-[1.1] tracking-tight">
        {nombre}
      </h1>
    </div>
  );
}

function ProductCalificacion({ calificacion }: { calificacion: number }) {
  if (!calificacion || calificacion === 0) {
    return (
      <div className="flex items-center gap-2 mt-4 text-muted-foreground text-[13px]">
        <CalificacionEstrellas rating={0} />
        <span className="italic ml-1">Sin calificaciones</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 mt-4">
      <CalificacionEstrellas rating={calificacion} />
      <span className="text-[13px] font-medium text-foreground ml-1">
        {calificacion.toFixed(1)}
      </span>
    </div>
  );
}

function ProductPrecio({ precio }: { precio: number }) {
  return (
    <div className="mt-6">
      <span className="text-3xl font-semibold tracking-[-0.02em] text-foreground">
        {formatearPrecio(precio)}
      </span>
    </div>
  );
}

function InfoVendedor({
  vendedor,
  calificacion,
}: {
  vendedor: string;
  calificacion: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 mt-4">
      <p className="text-[13px] text-muted-foreground">
        Vendido por{" "}
        <span className="text-foreground font-medium cursor-pointer hover:text-accent transition-colors underline underline-offset-4">
          {vendedor}
        </span>
      </p>
      <div className="flex items-center gap-1.5 opacity-80 text-[12px] text-muted-foreground">
        <span>|</span>
        {calificacion > 0 ? (
          <>
            <CalificacionEstrellas rating={calificacion} />
            <span className="font-medium text-foreground ml-0.5">
              {calificacion.toFixed(1)}
            </span>
          </>
        ) : (
          <span className="italic">Sin calificar</span>
        )}
      </div>
    </div>
  );
}

function ProductDetalles({
  tamano,
  genero,
}: {
  tamano: string;
  genero: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-8">
      <div>
        <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground mb-1.5">
          Tamaño
        </p>
        <p className="text-[15px] font-medium text-foreground">{tamano}</p>
      </div>
      <div>
        <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground mb-1.5">
          Género
        </p>
        <p className="text-[15px] font-medium text-foreground capitalize">
          {genero}
        </p>
      </div>
    </div>
  );
}

function ProductDescriptionBlock({
  descripcion,
  marca,
  tamano,
  genero,
}: {
  descripcion: string;
  marca: string;
  tamano: string;
  genero: string;
}) {
  return (
    <section
      aria-labelledby="acerca-fragancia-titulo"
      className="mt-14 lg:mt-16 pt-12 border-t border-border/50"
    >
      <div className="mx-auto max-w-4xl rounded-sm border border-border/60 bg-card p-6 sm:p-8 lg:p-10 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3 flex-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              Descripción editorial
            </span>
            <h2
              id="acerca-fragancia-titulo"
              className="font-serif text-[26px] md:text-[32px] font-normal text-foreground leading-tight tracking-tight"
            >
              Acerca de la fragancia
            </h2>
            <p className="text-[15px] md:text-[16px] text-muted-foreground leading-[1.8] font-light">
              {descripcion}
            </p>
          </div>

          <dl className="shrink-0 md:w-56 rounded-sm border border-border/50 bg-secondary/30 p-4 space-y-3 text-[13px]">
            <div>
              <dt className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                Casa / Marca
              </dt>
              <dd className="font-medium text-foreground mt-0.5">{marca}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                Presentación
              </dt>
              <dd className="font-medium text-foreground mt-0.5">{tamano}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                Perfil
              </dt>
              <dd className="font-medium text-foreground mt-0.5 capitalize">
                {genero}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

function extraerIdDeSlug(slug: string): string | undefined {
  return slug.split("-").pop();
}
