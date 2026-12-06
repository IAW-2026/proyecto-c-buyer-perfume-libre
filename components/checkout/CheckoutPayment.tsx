"use client";
import { useEffect, useState } from "react";
import { initMercadoPago, Payment } from "@mercadopago/sdk-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function CheckoutPayment({
  total,
  ordenId,
}: {
  total: number;
  ordenId: string;
}) {
  const [preferenceId, setPreferenceId] = useState<string | null>(null);
  const [isBrickReady, setIsBrickReady] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let cancelado = false;
    const controller = new AbortController();

    initMercadoPago(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!, {
      locale: "es-AR",
    });

    async function inicializarPreferencia() {
      try {
        const res = await fetch("/api/mercadopago/create-preference", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ total, ordenId }),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data?.preferenceId) {
          throw new Error(
            data?.error ||
              "No pudimos inicializar la pasarela de pago para esta orden.",
          );
        }

        if (!cancelado) {
          setErrorCarga(null);
          setPreferenceId(data.preferenceId);
        }
      } catch (error) {
        if (cancelado || (error instanceof Error && error.name === "AbortError")) {
          return;
        }
        const mensaje =
          error instanceof Error
            ? error.message
            : "Error al conectar con la pasarela de pago.";
        setErrorCarga(mensaje);
        toast.error(mensaje);
      }
    }

    void inicializarPreferencia();

    return () => {
      cancelado = true;
      controller.abort();
    };
  }, [total, ordenId, reintento]);

  if (errorCarga) {
    return (
      <div className="w-full min-h-87.5 flex flex-col items-center justify-center text-center p-6 gap-4">
        <AlertCircle className="w-10 h-10 text-destructive opacity-80" />
        <div className="space-y-1 max-w-sm">
          <p className="text-sm font-medium text-foreground">
            No pudimos conectar con Mercado Pago
          </p>
          <p className="text-xs text-muted-foreground">{errorCarga}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setErrorCarga(null);
              setPreferenceId(null);
              setIsBrickReady(false);
              setReintento((r) => r + 1);
            }}
          >
            Reintentar
          </Button>
          <Link
            href="/compras"
            className="text-xs underline text-muted-foreground hover:text-foreground"
          >
            Ver mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full relative min-h-87.5 flex flex-col justify-center">
      {(!preferenceId || !isBrickReady) && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-card">
          <Loader2 className="w-10 h-10 animate-spin text-foreground mb-4 opacity-80" />
          <p className="text-sm text-muted-foreground animate-pulse">
            Conectando pasarela segura...
          </p>
        </div>
      )}

      <div
        className={`transition-opacity duration-500 w-full ${isBrickReady ? "opacity-100" : "opacity-0 h-0 overflow-hidden"}`}
      >
        {preferenceId && (
          <Payment
            initialization={{
              amount: total,
              preferenceId: preferenceId,
              marketplace: true,
            }}
            customization={{
              visual: {
                style: {
                  theme: "default",
                  customVariables: {
                    baseColor: "#0f172a",
                    buttonTextColor: "#ffffff",
                    formBackgroundColor: "#ffffff",
                    textPrimaryColor: "#0f172a",
                    textSecondaryColor: "#64748b",
                    borderRadiusMedium: "4px",
                    borderRadiusLarge: "4px",
                  },
                },
              },
              paymentMethods: {
                ticket: "all",
                creditCard: "all",
                debitCard: "all",
                mercadoPago: "all",
              },
            }}
            onReady={() => {
              setIsBrickReady(true);
            }}
            onSubmit={async ({ formData }) => {
              try {
                const payload = { ...formData, ordenId };
                const response = await fetch(
                  "/api/mercadopago/process-payment",
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  },
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok || !data?.id) {
                  const mensaje =
                    data?.error ||
                    "No se pudo procesar el pago. Verifica los datos e intenta nuevamente.";
                  toast.error(mensaje);
                  return;
                }

                router.push(
                  `/checkout/resultado?payment_id=${data.id}&ordenId=${ordenId}`,
                );
              } catch (error) {
                console.error("Error enviando el pago:", error);
                toast.error(
                  "Hubo un problema al procesar el pago. Por favor, reintenta.",
                );
              }
            }}
            onError={async (error) => {
              if (error.type === "non_critical") {
                return;
              }
              toast.error(
                "Ocurrió un error en la pasarela de pagos. Por favor, recarga la página.",
              );
            }}
          />
        )}
      </div>
    </div>
  );
}
