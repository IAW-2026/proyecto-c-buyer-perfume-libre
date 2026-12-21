import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { parsearCantidadDirecta } from "@/lib/order-utils";

export const dynamic = "force-dynamic";

export default async function CheckoutIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ items?: string; directo?: string; cantidad?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const { items, directo, cantidad } = await searchParams;

  if (!items) {
    redirect("/carrito");
  }

  const params = new URLSearchParams();
  params.set("items", items);
  if (directo) {
    params.set("directo", directo);
  }
  if (directo === "true" && cantidad) {
    params.set("cantidad", String(parsearCantidadDirecta(cantidad)));
  }

  redirect(`/checkout/envio?${params.toString()}`);
}
