"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import {
  Heart,
  Home,
  LayoutDashboard,
  Loader2,
  LucideIcon,
  Menu,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import Link from "next/link";
import { useOptimisticAuth } from "./useOptimisticAuth";

interface MenuMovilProps {
  initialSignedIn: boolean;
  initialAdmin: boolean;
  initialCartCount?: number;
  initialFavCount?: number;
}

export default function MenuMovil({
  initialSignedIn,
  initialAdmin,
  initialCartCount = 0,
  initialFavCount = 0,
}: MenuMovilProps) {
  const { signedIn, esAdmin, isSigningOut } = useOptimisticAuth(
    initialSignedIn,
    initialAdmin,
  );

  return (
    <Sheet>
      <SheetTrigger
        disabled={isSigningOut}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "h-10 w-10 text-foreground hover:bg-secondary/10",
          isSigningOut && "pointer-events-none opacity-50",
        )}
      >
        <Menu className="h-6 w-6" strokeWidth={1.5} />
        <span className="sr-only">Abrir menú</span>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="w-[85vw] max-w-sm flex flex-col gap-8 pt-12 border-r-border/60 bg-card"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="font-serif text-[24px] font-normal text-foreground">
            Mi Cuenta
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-1">
          <div className="pb-3 mb-2 border-b border-border/40">
            <MobileMenuLink
              href="/"
              icon={Home}
              label="Inicio"
              disabled={isSigningOut}
            />
          </div>

          {isSigningOut ? (
            <Button
              disabled
              className="w-full mt-4 h-12 text-[11px] uppercase tracking-[0.08em] font-bold rounded-sm bg-muted text-muted-foreground"
            >
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Cerrando sesión...
            </Button>
          ) : signedIn ? (
            <div className="flex flex-col gap-1 animate-in fade-in duration-300">
              <div className="mb-6 px-4 py-3 bg-secondary/10 border border-border/40 rounded-sm">
                <UserButton showName />
              </div>

              {esAdmin === undefined ? (
                <div className="p-3.5">
                  <Skeleton className="h-5 w-32 rounded-sm" />
                </div>
              ) : esAdmin ? (
                <MobileMenuLink
                  href="/admin/dashboard"
                  icon={LayoutDashboard}
                  label="Panel de Control"
                  disabled={isSigningOut}
                />
              ) : null}
              <MobileMenuLink
                href="/compras"
                icon={ShoppingBag}
                label="Mis Compras"
                disabled={isSigningOut}
              />
              <MobileMenuLink
                href="/favoritos"
                icon={Heart}
                label="Lista de Deseos"
                count={initialFavCount}
                disabled={isSigningOut}
              />
              <MobileMenuLink
                href="/carrito"
                icon={ShoppingCart}
                label="Carrito"
                count={initialCartCount}
                disabled={isSigningOut}
              />
            </div>
          ) : (
            <div className="animate-in fade-in duration-300">
              <SignInButton mode="modal">
                <Button className="w-full mt-4 h-12 text-[11px] uppercase tracking-[0.08em] font-bold rounded-sm bg-foreground text-background hover:bg-foreground/90">
                  Ingresar a mi cuenta
                </Button>
              </SignInButton>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileMenuLink({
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
    <SheetClose
      render={
        <Link
          href={href}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          onClick={(e) => {
            if (disabled) e.preventDefault();
          }}
          className={cn(
            "flex items-center justify-between gap-4 p-3.5 rounded-sm hover:bg-secondary/10 transition-colors text-foreground",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <span className="flex items-center gap-4">
            <Icon className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
            <span className="font-medium text-[14px]">{label}</span>
          </span>
          {count > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-[11px] font-semibold">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      }
      nativeButton={false}
    ></SheetClose>
  );
}
