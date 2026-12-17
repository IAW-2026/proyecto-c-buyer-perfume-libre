// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import type { ReactNode } from "react";
import CheckoutPayment from "../CheckoutPayment";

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

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock("@mercadopago/sdk-react", () => ({
  initMercadoPago: vi.fn(),
  Payment: () => <div data-testid="mp-payment-brick" />,
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CheckoutPayment - Estado de orden ya pagada", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("muestra solo el botón Ver mis pedidos (sin Reintentar) cuando la orden ya fue pagada (409)", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: "La orden ya ha sido pagada previamente",
          yaPagada: true,
        }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<CheckoutPayment total={148500} ordenId="ord_pagada_1" />);

    await waitFor(() => {
      expect(screen.getByText(/esta orden ya fue pagada/i)).toBeTruthy();
    });

    const linkPedidos = screen.getByRole("link", {
      name: /ver mis pedidos/i,
    });
    expect(linkPedidos.getAttribute("href")).toBe("/compras");
    expect(screen.queryByRole("button", { name: /reintentar/i })).toBeNull();
  });

  it("muestra Reintentar ante un error real de conexión con Mercado Pago", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: "Error temporal de pasarela" }),
        { status: 502, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<CheckoutPayment total={148500} ordenId="ord_error_1" />);

    await waitFor(() => {
      expect(
        screen.getByText(/no pudimos conectar con mercado pago/i),
      ).toBeTruthy();
    });

    expect(screen.getByRole("button", { name: /reintentar/i })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /ver mis pedidos/i }),
    ).toBeTruthy();
  });
});
