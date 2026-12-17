"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import {
  Heart,
  LayoutDashboard,
  Loader2,
  LucideIcon,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { Button, buttonVariants } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useOptimisticAuth } from "./useOptimisticAuth";

interface AccionesUsuarioProps {
  initialSignedIn: boolean;
  initialAdmin: boolean;
  initialCartCount?: number;
  initialFavCount?: number;
}

export default function AccionesUsuario({
  initialSignedIn,
  initialAdmin,
  initialCartCount = 0,
  initialFavCount = 0,
}: AccionesUsuarioProps) {
  const { signedIn, esAdmin, user, isSigningOut } = useOptimisticAuth(
    initialSignedIn,
    initialAdmin,
  );

  return (
    <div className="flex items-center gap-2 md:gap-4 shrink-0">
      {isSigningOut ? (
        <Button
          variant="outline"
          disabled
          aria-live="polite"
          className="text-[11px] uppercase tracking-[0.08em] font-bold rounded-sm h-9 px-4 border-border/60 opacity-70"
        >
          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
          Cerrando sesión...
        </Button>
      ) : !signedIn ? (
        <div className="animate-in fade-in duration-300">
          <SignInButton mode="modal">
            <Button
              variant="outline"
              className="text-[11px] uppercase tracking-[0.08em] font-bold rounded-sm h-9 px-4 border-border/60 hover:bg-secondary/20"
            >
              Ingresar
            </Button>
          </SignInButton>
        </div>
      ) : (
        <div className="hidden md:flex items-center gap-2 animate-in fade-in duration-300">
          {esAdmin === undefined ? (
            <Skeleton className="h-9 w-9 rounded-sm" />
          ) : esAdmin ? (
            <HeaderButton
              href="/admin/dashboard"
              icon={LayoutDashboard}
              label="Admin"
              disabled={isSigningOut}
            />
          ) : null}
          <HeaderButton
            href="/compras"
            icon={ShoppingBag}
            label="Compras"
            disabled={isSigningOut}
          />
          <HeaderButton
            href="/favoritos"
            icon={Heart}
            label="Favoritos"
            count={initialFavCount}
            disabled={isSigningOut}
          />
          <HeaderButton
            href="/carrito"
            icon={ShoppingCart}
            label="Carrito"
            count={initialCartCount}
            disabled={isSigningOut}
          />
          <div className="relative w-7 h-7 flex items-center justify-center shrink-0 mx-1.5 rounded-full overflow-hidden">
            {user?.imageUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.imageUrl}
                alt="Avatar"
                className="absolute inset-0 w-full h-full object-cover rounded-full pointer-events-none"
              />
            )}
            <UserButton />
          </div>
        </div>
      )}
    </div>
  );
}

function HeaderButton({
  href,
  icon: Icon,
  label,
  count = 0,
  disabled = false,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  count?: number;
  disabled?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(e) => {
        if (disabled) e.preventDefault();
      }}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "relative text-foreground hover:text-accent hover:bg-secondary/10 transition-colors",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.5} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-foreground text-background text-[10px] font-bold leading-4 text-center"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
      <span className="sr-only">{label}</span>
    </Link>
  );
}
