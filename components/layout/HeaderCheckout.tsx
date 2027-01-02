import CheckoutStepper from "@/components/checkout/CheckoutStepper";

export default function HeaderCheckout() {
  return (
    <header className="w-full border-b border-border/60 bg-background/95 backdrop-blur-sm sticky top-0 z-50 shadow-[0_1px_4px_rgba(28,21,16,0.03)]">
      <CheckoutStepper />
    </header>
  );
}
