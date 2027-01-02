import Header from "@/components/layout/header";
import Footer from "@/components/layout/Footer";

export default function TiendaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main id="main-content" className="flex-1 flex flex-col">{children}</main>

      <Footer />
    </div>
  );
}
