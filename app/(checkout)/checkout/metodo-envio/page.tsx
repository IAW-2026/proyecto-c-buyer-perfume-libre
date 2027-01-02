import Link from "next/link";
import { obtenerDireccionPorId } from "@/actions/direcciones";
import PanelMetodosEnvio from "../../../../components/checkout/PanelMetodosEnvio";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, MapPinned, Truck } from "lucide-react";
import { obtenerCotizacionesEnvio } from "@/lib/api";
import { parsearCantidadDirecta } from "@/lib/order-utils";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<{
    direccionId?: string;
    items?: string;
    directo?: string;
    cantidad?: string;
  }>;
};

export const metadata = {
  title: "Método de Envío - Perfume Libre",
  description: "Selecciona el método de envío para tu compra",
};

export default async function MetodoEnvioPage({ searchParams }: Props) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { direccionId, items, directo, cantidad } = await searchParams;
  if (!direccionId) redirect("/checkout/envio");

  const productosIds = items ? items.split(",") : [];
  const esCompraDirecta = directo === "true";
  const cantidadDirecta = esCompraDirecta
    ? parsearCantidadDirecta(cantidad)
    : 1;

  let direccion;
  try {
    direccion = await obtenerDireccionPorId(direccionId);
  } catch {
    redirect("/checkout/envio");
  }

  const opcionesDeEnvio = await obtenerCotizacionesEnvio(
    direccion.codigoPostal,
    direccion.calle,
  );

  const volverParams = new URLSearchParams();
  if (items) volverParams.set("items", items);
  if (directo) volverParams.set("directo", directo);
  if (esCompraDirecta) {
    volverParams.set("cantidad", String(cantidadDirecta));
  }
  const volverHref = volverParams.toString()
    ? `/checkout/envio?${volverParams.toString()}`
    : "/checkout/envio";

  return (
    <div className="container mx-auto px-4 py-8 md:px-8 max-w-6xl animate-in fade-in duration-300">
      <div className="mb-5">
        <Link
          href={volverHref}
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Cambiar dirección de entrega
        </Link>
      </div>

      <div className="mb-6 sm:mb-8">
        <h1 className="font-serif text-[28px] sm:text-[34px] font-normal text-foreground leading-[1.1] tracking-tight">
          Elegí el envío
        </h1>
        <p className="text-[13px] sm:text-[14px] font-light text-muted-foreground mt-1.5">
          Tarifas calculadas según el código postal de destino.
        </p>
      </div>

      <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-1 lg:col-start-3 order-1 lg:order-2 w-full lg:sticky lg:top-32">
          <DireccionSeleccionadaCard {...direccion} />
        </div>

        <div className="lg:col-span-2 lg:col-start-1 order-2 lg:order-1 w-full">
          <Card className="bg-card border border-border/60 rounded-sm shadow-sm overflow-hidden py-0 gap-0">
            <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5 sm:px-6">
              <CardTitle className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 text-foreground">
                <Truck className="h-4 w-4 text-accent" />
                Servicios disponibles
              </CardTitle>
            </CardHeader>

            <PanelMetodosEnvio
              opciones={opcionesDeEnvio}
              direccionId={direccionId}
              productosIds={productosIds}
              esCompraDirecta={esCompraDirecta}
              cantidadDirecta={cantidadDirecta}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

function DireccionSeleccionadaCard({
  nombreDestinatario,
  calle,
  altura,
  pisoDepto,
  localidad,
  provincia,
  codigoPostal,
  telefono,
}: {
  nombreDestinatario: string;
  calle: string;
  altura: string;
  pisoDepto: string | null;
  localidad: string;
  provincia: string;
  codigoPostal: string;
  telefono: string;
}) {
  return (
    <Card className="rounded-sm border-border/60 bg-card shadow-sm overflow-hidden py-0 gap-0">
      <CardHeader className="rounded-none bg-secondary/30 border-b border-border/40 py-4 px-5">
        <div className="flex items-center gap-2 text-foreground">
          <MapPinned className="h-4 w-4 text-accent" />
          <CardTitle className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-foreground">
            Destino del envío
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <div className="space-y-1.5 text-[13px] font-light text-muted-foreground leading-relaxed">
          <p className="font-serif font-normal text-foreground text-[17px] sm:text-[18px] leading-snug">
            {calle} {altura}
            {pisoDepto && (
              <>
                <span className="hidden sm:inline"> · </span>
                <span className="block sm:inline text-[14px] sm:text-[18px] text-foreground/85">
                  {pisoDepto}
                </span>
              </>
            )}
          </p>
          <p>
            <span>
              {localidad}, {provincia}
            </span>
            <span className="hidden sm:inline mx-1 text-border/80">·</span>
            <span className="block sm:inline tabular-nums">
              CP {codigoPostal}
            </span>
          </p>
          <p className="text-[12px] text-foreground/80 pt-1">
            <span>
              Recibe: <span className="font-medium">{nombreDestinatario}</span>
            </span>
            <span className="hidden sm:inline"> · </span>
            <span className="block sm:inline tabular-nums">{telefono}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
