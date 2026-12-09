import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { Receipt } from "lucide-react";
import StatusScreenPayment from "@/components/checkout/StatusScreenPayment";
import { obtenerEstadoOrdenDeUsuario } from "@/lib/services/ordenes";
import { EstadosOrden } from "@/schema/perfume.schema";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ payment_id?: string; ordenId?: string }>;
};

export const metadata: Metadata = {
  title: "Estado del Pago - Perfume Libre",
};

export default async function CheckoutResultadoPage({ searchParams }: Props) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { payment_id, ordenId } = await searchParams;

  // Si no hay ID de pago de Mercado Pago, lo mandamos al carrito
  if (!payment_id || !ordenId) redirect("/carrito");

  const estadoOrden = await obtenerEstadoOrdenDeUsuario(ordenId, userId);
  if (!estadoOrden) redirect("/compras");
  const estadoValidado = EstadosOrden.parse(estadoOrden.estado);
  const ordenCancelada = estadoValidado === EstadosOrden.enum.CANCELADO;

  return (
    <div className="w-full bg-secondary/15 flex flex-1 items-center justify-center px-4 py-10 md:py-14">
      {/* Sin overflow-hidden en el contenedor para que StatusScreen de Mercado Pago pueda expandirse */}
      <div className="w-full max-w-lg shadow-sm border border-border/60 rounded-sm bg-card">
        <div className="border-b border-border/40 bg-secondary/30 px-6 py-5 text-center">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-1.5">
            <Receipt className="h-3.5 w-3.5" />
            Comprobante
          </div>
          <h1 className="font-serif text-[24px] sm:text-[26px] font-normal text-foreground tracking-tight">
            Resumen de tu transacción
          </h1>
          {ordenId && (
            <p className="text-[12px] text-muted-foreground mt-1.5">
              Orden{" "}
              <span className="font-mono text-foreground/80">
                #{ordenId}
              </span>
            </p>
          )}
        </div>

        <div className="p-6">
          <StatusScreenPayment paymentId={payment_id} />

          <div className="mt-6 flex flex-col gap-3">
            {ordenCancelada && (
              <Link
                href={`/checkout/pago?ordenId=${ordenId}`}
                className="w-full h-12 flex items-center justify-center text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90 transition-all shadow-sm"
              >
                Volver a intentar el pago
              </Link>
            )}

            <Link
              href="/compras"
              className="w-full h-12 flex items-center justify-center text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm border border-border/60 text-foreground hover:bg-secondary/60 transition-all"
            >
              Ver mis pedidos
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
