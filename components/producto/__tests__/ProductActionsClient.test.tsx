// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import type { ReactNode } from "react";
import ProductActionsClient from "../ProductActionsClient";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/carrito/botonAgregarCarrito", () => ({
  BotonAgregarCarrito: ({ cantidad }: { cantidad?: number }) => (
    <button type="button" data-testid="agregar-carrito">
      Agregar ({cantidad ?? 1})
    </button>
  ),
}));

afterEach(() => {
  cleanup();
});

describe("ProductActionsClient - Compra directa con cantidad", () => {
  it("actualiza el link de Comprar ahora con la cantidad seleccionada", () => {
    render(<ProductActionsClient perfumeId="perf_99" />);

    const linkComprar = screen.getByRole("link", { name: /comprar ahora/i });
    expect(linkComprar.getAttribute("href")).toBe(
      "/checkout/envio?items=perf_99&directo=true&cantidad=1",
    );

    const btnAumentar = screen.getByRole("button", {
      name: /aumentar cantidad/i,
    });
    fireEvent.click(btnAumentar);
    fireEvent.click(btnAumentar);

    expect(linkComprar.getAttribute("href")).toBe(
      "/checkout/envio?items=perf_99&directo=true&cantidad=3",
    );
  });
});
