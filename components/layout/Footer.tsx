import Link from "next/link";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import SiteBrand from "./SiteBrand";

export default function Footer({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  if (variant === "compact") {
    return (
      <footer className="w-full border-t border-border/60 bg-card/60 py-6 mt-auto">
        <div className="container mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent shrink-0" />
            <span>
              Checkout protegido con Mercado Pago · Vendedores verificados
            </span>
          </div>
          <p>© {new Date().getFullYear()} Perfume Libre</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="w-full border-t border-border/60 bg-card mt-16">
      <div className="container mx-auto px-4 md:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <SiteBrand />
            <p className="text-[13px] font-light text-muted-foreground leading-relaxed max-w-xs">
              Marketplace C2C curado de fragancias originales. Compra y descubre
              perfumes de vendedores verificados con envíos a todo el país.
            </p>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold text-foreground/80">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>Reseñas resumidas con IA</span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
              Explorar
            </h3>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-foreground transition-colors">
                  Catálogo completo
                </Link>
              </li>
              <li>
                <Link
                  href="/?genero=Mujer"
                  className="hover:text-foreground transition-colors"
                >
                  Fragancias Mujer
                </Link>
              </li>
              <li>
                <Link
                  href="/?genero=Hombre"
                  className="hover:text-foreground transition-colors"
                >
                  Fragancias Hombre
                </Link>
              </li>
              <li>
                <Link
                  href="/?genero=Unisex"
                  className="hover:text-foreground transition-colors"
                >
                  Fragancias Unisex
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
              Mi Cuenta
            </h3>
            <ul className="space-y-2.5 text-[13px] text-muted-foreground">
              <li>
                <Link
                  href="/compras"
                  className="hover:text-foreground transition-colors"
                >
                  Mis Compras
                </Link>
              </li>
              <li>
                <Link
                  href="/favoritos"
                  className="hover:text-foreground transition-colors"
                >
                  Lista de Deseos
                </Link>
              </li>
              <li>
                <Link
                  href="/carrito"
                  className="hover:text-foreground transition-colors"
                >
                  Bolsa de Compras
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
              Envíos y Pagos
            </h3>
            <div className="space-y-3 text-[13px] text-muted-foreground font-light">
              <div className="flex items-start gap-2.5">
                <Truck className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <span>
                  Correo Argentino, Andreani, OCA y DHL con seguimiento en
                  tiempo real.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <span>
                  Pagos seguros procesados con Mercado Pago en cuotas o débito.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-muted-foreground">
          <p>© {new Date().getFullYear()} Perfume Libre. Todos los derechos reservados.</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-wider">
            <span className="px-2.5 py-1 rounded-sm border border-border/60 bg-secondary/40 text-foreground/80">
              Mercado Pago
            </span>
            <span className="px-2.5 py-1 rounded-sm border border-border/60 bg-secondary/40 text-foreground/80">
              Envíos Nacionales
            </span>
            <span className="px-2.5 py-1 rounded-sm border border-border/60 bg-secondary/40 text-foreground/80">
              Compra Protegida
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
