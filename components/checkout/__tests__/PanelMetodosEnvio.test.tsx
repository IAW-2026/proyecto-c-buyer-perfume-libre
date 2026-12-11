// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import PanelMetodosEnvio from "../PanelMetodosEnvio";

const mockIniciarProcesamientoCompra = vi.fn();

vi.mock("@/actions/checkout", () => ({
  iniciarProcesamientoCompra: (args: unknown) =>
    mockIniciarProcesamientoCompra(args),
}));

afterEach(() => {
  cleanup();
});

describe("PanelMetodosEnvio - Reenvío de cantidad directa", () => {
  beforeEach(() => {
    mockIniciarProcesamientoCompra.mockReset();
    mockIniciarProcesamientoCompra.mockResolvedValue({ success: true });
  });

  it("envía cantidadDirecta al iniciar el procesamiento de compra directa", async () => {
    render(
      <PanelMetodosEnvio
        opciones={[
          {
            operador: "Andreani",
            tipo_servicio: "Estandar",
            precio: 3500,
            demora_dias: 3,
          },
        ]}
        direccionId="dir_1"
        productosIds={["perf_99"]}
        esCompraDirecta={true}
        cantidadDirecta={3}
      />,
    );

    const btnConfirmar = screen.getByRole("button", {
      name: /confirmar envío/i,
    });
    fireEvent.click(btnConfirmar);

    await waitFor(() => {
      expect(mockIniciarProcesamientoCompra).toHaveBeenCalledWith({
        direccionId: "dir_1",
        datosEnvio: {
          operador: "Andreani",
          tipo_servicio: "Estandar",
          precio: 3500,
          demora_dias: 3,
        },
        productosIds: ["perf_99"],
        esCompraDirecta: true,
        cantidadDirecta: 3,
      });
    });
  });
});
