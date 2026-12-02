import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CheckoutIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ items?: string; directo?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const { items, directo } = await searchParams;

  if (!items) {
    redirect("/carrito");
  }

  const params = new URLSearchParams();
  params.set("items", items);
  if (directo) {
    params.set("directo", directo);
  }

  redirect(`/checkout/envio?${params.toString()}`);
}
