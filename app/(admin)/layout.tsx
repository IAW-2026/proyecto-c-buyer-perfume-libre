import { redirect } from "next/navigation";
import { requireAdmin, UnauthorizedError } from "@/lib/auth/guards";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/sign-in");
    }
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-accent/30 selection:text-foreground">
      <AdminHeader />

      <main id="main-content" className="flex-1 container mx-auto p-4 md:p-8 max-w-7xl animate-in fade-in duration-300">
        <AdminNav />

        {children}
      </main>
    </div>
  );
}
