"use client";
import {
  type ComponentProps,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { initMercadoPago, Payment } from "@mercadopago/sdk-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAYMENT_CUSTOMIZATION = {
  visual: {
    style: {
      theme: "default" as const,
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
    ticket: "all" as const,
    creditCard: "all" as const,
    debitCard: "all" as const,
    mercadoPago: "all" as const,
  },
};

const MemoizedPayment = memo(Payment);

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
  const [errorPago, setErrorPago] = useState<string | null>(null);
  const [ordenYaPagada, setOrdenYaPagada] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [brickResetCount, setBrickResetCount] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (errorPago) {
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [errorPago]);

  const paymentInitialization = useMemo(
    () =>
      preferenceId
        ? {
            amount: total,
            preferenceId,
            marketplace: true,
          }
        : null,
    [total, preferenceId],
  );

  const handleBrickReady = useCallback(() => {
    setIsBrickReady(true);
  }, []);

  const handleBrickSubmit = useCallback<
    NonNullable<ComponentProps<typeof Payment>["onSubmit"]>
  >(
    async ({ formData }) => {
      setErrorPago(null);
      try {
        const payload = { ...formData, ordenId };
        const response = await fetch("/api/mercadopago/process-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data?.id) {
          const mensaje =
            data?.error ||
            "No se pudo procesar el pago. Verifica los datos e intenta nuevamente.";
          setErrorPago(mensaje);
          toast.error(mensaje);
          setIsBrickReady(false);
          setBrickResetCount((c) => c + 1);
          return;
        }

        router.push(
          `/checkout/resultado?payment_id=${data.id}&ordenId=${ordenId}`,
        );
      } catch {
        const mensaje =
          "Hubo un problema al procesar el pago. Por favor, reintenta.";
        setErrorPago(mensaje);
        toast.error(mensaje);
        setIsBrickReady(false);
        setBrickResetCount((c) => c + 1);
      }
    },
    [ordenId, router],
  );

  const handleBrickError = useCallback(
    async (error: { type?: string }) => {
      if (error.type === "non_critical") {
        return;
      }
      const mensaje =
        "Ocurrió un error en la pasarela de pagos. Por favor, reintentá.";
      setErrorCarga(mensaje);
      toast.error(mensaje);
    },
    [],
  );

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

        if (res.status === 409 || data?.yaPagada === true) {
          if (!cancelado) {
            setErrorCarga(null);
            setOrdenYaPagada(true);
          }
          return;
        }

        if (!res.ok || !data?.preferenceId) {
          throw new Error(
            data?.error ||
              "No pudimos inicializar la pasarela de pago para esta orden.",
          );
        }

        if (!cancelado) {
          setErrorCarga(null);
          setOrdenYaPagada(false);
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

  if (ordenYaPagada) {
    return (
      <div className="w-full min-h-87.5 flex flex-col items-center justify-center text-center p-6 gap-5">
        <div className="h-12 w-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6 text-emerald-700" />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <p className="font-serif text-[22px] text-foreground leading-tight">
            Esta orden ya fue pagada
          </p>
          <p className="text-[13px] font-light text-muted-foreground leading-relaxed">
            Tu pago ya se encuentra acreditado. Podés revisar el estado de tu
            compra desde tus pedidos.
          </p>
        </div>
        <Link
          href="/compras"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-11 px-6 text-[11px] uppercase tracking-[0.14em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90",
          )}
        >
          Ver mis pedidos
        </Link>
      </div>
    );
  }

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
              setErrorPago(null);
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

      {errorPago && (
        <div
          ref={alertRef}
          role="alert"
          className="mb-4 rounded-sm border border-destructive/30 bg-destructive/5 p-4 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-foreground">
              Mercado Pago no está disponible en este momento
            </p>
            <p className="text-xs text-muted-foreground">{errorPago}</p>
          </div>
        </div>
      )}

      <div
        className={`transition-opacity duration-500 w-full ${isBrickReady ? "opacity-100" : "opacity-0 h-0 overflow-hidden"}`}
      >
        {paymentInitialization && (
          <MemoizedPayment
            key={`${preferenceId}-${brickResetCount}`}
            initialization={paymentInitialization}
            customization={PAYMENT_CUSTOMIZATION}
            onReady={handleBrickReady}
            onSubmit={handleBrickSubmit}
            onError={handleBrickError}
          />
        )}
      </div>
    </div>
  );
}
