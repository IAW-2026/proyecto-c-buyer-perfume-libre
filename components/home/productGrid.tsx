import ProductCard from "@/components/home/productCard";
import { obtenerCatalogo } from "@/lib/api";
import Paginador from "./paginador";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "../ui/button";

export default async function ProductGrid({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const page = Number(searchParams.page) || 1;
  const limit = 16;

  const { items, total } = await obtenerCatalogo({
    q: searchParams.q,
    marca: searchParams.marca,
    genero: searchParams.genero,
    tamano: searchParams.tamano,
    precioMin: searchParams.precioMin,
    precioMax: searchParams.precioMax,
    orden: searchParams.orden,
    page,
    limit,
  });

  if (items.length === 0) {
    return (
      <div
        id="catalogo"
        className="flex flex-col items-center justify-center rounded-sm border border-dashed border-border bg-card/50 py-24 px-6 text-center animate-in fade-in duration-500"
      >
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <SearchX className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="mb-2 font-serif text-2xl font-normal tracking-tight text-foreground">
          No encontramos ningún perfume
        </h2>
        <p className="mb-8 max-w-md text-[14px] text-muted-foreground">
          No hay productos que coincidan con los filtros seleccionados. Intenta
          ajustarlos, cambiar las categorías o realizar una nueva búsqueda.
        </p>
        <Link href="/" className={buttonVariants({ variant: "default" })}>
          Limpiar filtros
        </Link>
      </div>
    );
  }

  return (
    <div id="catalogo" className="w-full min-w-0 space-y-8 scroll-mt-32">
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <h2 className="sr-only">Catálogo de Fragancias</h2>
        <p className="text-[12px] text-muted-foreground">
          Mostrando{" "}
          <span className="font-semibold text-foreground">{items.length}</span>{" "}
          de <span className="font-semibold text-foreground">{total}</span>{" "}
          {total === 1 ? "fragancia" : "fragancias"}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
        {items.map((perfume, index) => (
          <ProductCard
            key={perfume.id}
            {...perfume}
            prioridad={index === 0}
          />
        ))}
      </div>

      <div className="flex justify-center border-t border-border pt-6 pb-4">
        <Paginador total={total} limite={limit} paginaActual={page} />
      </div>
    </div>
  );
}
