import HeroBanner from "@/components/home/HeroBanner";
import TiendaCatalogoClient from "../../components/home/tiendaCatalogoClient";
import ProductGrid from "@/components/home/productGrid";
import ProductGridSkeleton from "@/components/home/productSkeleton";
import { Suspense } from "react";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export const metadata = {
  title: "Perfume Libre",
  description: "Explora nuestra tienda online de perfumes",
};

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const searchParamsNormalizados = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (Array.isArray(valor)) {
      for (const item of valor) {
        searchParamsNormalizados.append(clave, item);
      }
    } else if (valor !== undefined) {
      searchParamsNormalizados.append(clave, valor);
    }
  }
  const suspenseKey = searchParamsNormalizados.toString();

  return (
    <div className="container mx-auto px-4">
      <Suspense
        fallback={
          <div className="relative left-1/2 right-1/2 mb-8 w-screen -translate-x-1/2 bg-[#15100c] h-85 md:h-100 border-b border-border/20" />
        }
      >
        <HeroBanner />
      </Suspense>

      <TiendaCatalogoClient>
        <Suspense key={suspenseKey} fallback={<ProductGridSkeleton />}>
          <ProductGrid searchParams={params} />
        </Suspense>
      </TiendaCatalogoClient>
    </div>
  );
}
