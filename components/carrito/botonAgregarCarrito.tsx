"use client";

import { useEffect, useTransition } from "react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { useAuth, useClerk } from "@clerk/nextjs";
import { agregarAlCarrito } from "@/actions/carrito";
import { Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

type BotonAgregarCarritoProps = {
  perfumeId: string;
  cantidad?: number;
  soloIconoMobile?: boolean;
} & Pick<ComponentProps<typeof Button>, "className" | "variant" | "size">;

function notificarResultadoAgregarCarrito(
  res: Awaited<ReturnType<typeof agregarAlCarrito>>,
) {
  if (res.success) {
    if (res.data.yaEnCarrito) {
      toast.info("Este producto ya está en tu carrito");
    } else {
      toast.success("¡Agregado al carrito!");
    }
  } else {
    toast.error("No se pudo agregar al carrito", {
      description: res.error.message,
    });
  }
}

export function BotonAgregarCarrito({
  perfumeId,
  cantidad = 1,
  className,
  variant,
  size,
  soloIconoMobile = false,
}: BotonAgregarCarritoProps) {
  const { userId, isLoaded } = useAuth();
  const clerk = useClerk();

  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (isLoaded && userId) {
      const agregarPendiente = localStorage.getItem("intencionAgregarCarrito");

      if (agregarPendiente === perfumeId) {
        localStorage.removeItem("intencionAgregarCarrito");

        agregarAlCarrito({ productoId: perfumeId })
          .then(notificarResultadoAgregarCarrito)
          .catch(() => {
            toast.error("Hubo un problema al guardar tu producto.");
          });
      }
    }
  }, [isLoaded, userId, perfumeId]);

  const handleAgregarAlCarrito = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userId) {
      localStorage.setItem("intencionAgregarCarrito", perfumeId);
      clerk.openSignIn();
      return;
    }

    startTransition(async () => {
      try {
        const res = await agregarAlCarrito({ productoId: perfumeId, cantidad });
        notificarResultadoAgregarCarrito(res);
      } catch {
        toast.error("No se pudo agregar al carrito", {
          description: "Por favor, intentá nuevamente en unos minutos.",
        });
      }
    });
  };

  return (
    <Button
      className={className}
      variant={variant}
      size={size}
      onClick={handleAgregarAlCarrito}
      disabled={isPending}
    >
      {isPending ? (
        <Loader2
          className={`h-4 w-4 animate-spin ${soloIconoMobile ? "sm:mr-2" : "mr-2"}`}
        />
      ) : (
        <ShoppingCart
          className={`h-4 w-4 ${soloIconoMobile ? "sm:mr-2" : "mr-2"}`}
        />
      )}

      <span className={soloIconoMobile ? "sr-only sm:not-sr-only" : ""}>
        {isPending ? "Agregando..." : "Agregar al carrito"}
      </span>
    </Button>
  );
}
