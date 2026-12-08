import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import SiteBrand from "./SiteBrand";
import { BarraDeBusqueda } from "./BarraDeBusqueda";
import { BarraDeBusquedaSkeleton } from "@/components/layout/BarraDeBusquedaSkeleton";
import MenuMovil from "./MenuMovil";
import AccionesUsuario from "./AccionesUsuario";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";

const CATEGORIAS_HEADER = [
  { label: "Catálogo", href: "/" },
  { label: "Mujer", href: "/?genero=Mujer" },
  { label: "Hombre", href: "/?genero=Hombre" },
  { label: "Unisex", href: "/?genero=Unisex" },
  { label: "Dior", href: "/?marca=Dior" },
  { label: "Chanel", href: "/?marca=Chanel" },
  { label: "Carolina Herrera", href: "/?marca=Carolina+Herrera" },
];

export default async function Header() {
  const { userId, sessionClaims } = await auth();
  const initialSignedIn = !!userId;
  const initialAdmin = sessionClaims?.metadata?.rol === "ADMIN";

  let initialCartCount = 0;
  let initialFavCount = 0;

  if (userId) {
    try {
      const [carritoAgg, favCount] = await Promise.all([
        prisma.carrito.aggregate({
          where: { usuarioId: userId },
          _sum: { cantidad: true },
        }),
        prisma.favorito.count({
          where: { usuarioId: userId },
        }),
      ]);
      initialCartCount = carritoAgg._sum.cantidad ?? 0;
      initialFavCount = favCount;
    } catch {
      initialCartCount = 0;
      initialFavCount = 0;
    }
  }

  return (
    <header className="w-full border-b border-border/60 bg-card sticky top-0 z-50 shadow-[0_1px_4px_rgba(28,21,16,0.03)]">
      <div className="w-full bg-[#15100c] text-[#FAF8F4]/90 py-1.5 px-4 text-center text-[10px] sm:text-[11px] uppercase tracking-[0.14em] font-medium">
        Envíos a todo el país · Compra protegida con Mercado Pago · Vendedores
        verificados
      </div>

      <div className="container mx-auto px-4 md:px-8 py-3 flex flex-col gap-3 relative">
        <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-y-3 relative min-h-11 w-full">
          {/* Menú móvil */}
          <div className="md:hidden flex items-center z-10 order-1">
            <MenuMovil
              initialSignedIn={initialSignedIn}
              initialAdmin={initialAdmin}
              initialCartCount={initialCartCount}
              initialFavCount={initialFavCount}
            />
          </div>

          {/* Marca / Logo */}
          <div className="flex items-center justify-center md:justify-start order-1 md:order-1 md:w-52 lg:w-60 shrink-0">
            <SiteBrand />
          </div>

          {/* Barra de búsqueda única (visible en móvil debajo y centrada en escritorio) */}
          <div className="order-3 w-full md:order-2 md:flex-1 md:px-4 min-w-0">
            <Suspense fallback={<BarraDeBusquedaSkeleton />}>
              <BarraDeBusqueda />
            </Suspense>
          </div>

          {/* Acciones de usuario */}
          <div className="order-2 md:order-3 md:w-52 lg:w-60 flex items-center justify-end shrink-0">
            <AccionesUsuario
              initialSignedIn={initialSignedIn}
              initialAdmin={initialAdmin}
              initialCartCount={initialCartCount}
              initialFavCount={initialFavCount}
            />
          </div>
        </div>

        <nav
          aria-label="Categorías destacadas"
          className="hidden md:flex items-center justify-center gap-6 pt-2 border-t border-border/40"
        >
          {CATEGORIAS_HEADER.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-[11px] uppercase tracking-[0.12em] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
