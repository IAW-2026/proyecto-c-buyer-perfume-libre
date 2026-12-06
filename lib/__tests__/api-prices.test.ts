import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  obtenerCatalogo,
  obtenerDetallePerfume,
  obtenerProductosFavoritos,
  obtenerProductosCarrito,
  obtenerSnapshotsProductos,
} from "../api";
import { prismaMock } from "@/tests/helpers/prisma-mock";

const mockObtenerProductos = vi.fn();
const mockObtenerProductoPorId = vi.fn();

vi.mock("@/lib/integrations/seller-client", () => ({
  sellerClient: {
    obtenerProductos: (...args: unknown[]) => mockObtenerProductos(...args),
    obtenerProductoPorId: (...args: unknown[]) =>
      mockObtenerProductoPorId(...args),
  },
}));

vi.mock("@/lib/integrations/feedback-client", () => ({
  feedbackClient: {
    obtenerResumenProducto: vi.fn().mockResolvedValue({ promedio_producto: 0 }),
    obtenerResumenVendedor: vi.fn().mockResolvedValue({ promedio_vendedor: 0 }),
  },
}));

describe("lib/api.ts - Consistencia de conversión de precios a centavos", () => {
  const originalUseRealApi = process.env.USE_REAL_API;

  beforeEach(() => {
    process.env.USE_REAL_API = "true";
    mockObtenerProductos.mockReset();
    mockObtenerProductoPorId.mockReset();

    prismaMock.resenaProducto.groupBy.mockResolvedValue([]);
    prismaMock.resenaProducto.aggregate.mockResolvedValue({
      _avg: { puntuacion: null },
      _count: { id: 0 },
    });
    prismaMock.resenaVendedor.aggregate.mockResolvedValue({
      _avg: { puntuacion: null },
      _count: { id: 0 },
    });

    mockObtenerProductos.mockResolvedValue({
      items: [
        {
          producto_id: "prod_decimal_1",
          titulo: "Dior Sauvage",
          precio: 1450.55,
          imagen: "https://example.com/perfume.jpg",
        },
      ],
      total: 1,
    });

    mockObtenerProductoPorId.mockResolvedValue({
      producto: {
        producto_id: "prod_decimal_1",
        titulo: "Dior Sauvage",
        descripcion: "Descripción de prueba",
        precio: 1450.55,
        imagen: "https://example.com/perfume.jpg",
        vendedor_id: "vend_1",
      },
      vendedor: {
        nombre: "Maison Dior",
        clerk_id: "user_vend_1",
      },
    });
  });

  afterEach(() => {
    if (originalUseRealApi === undefined) {
      delete process.env.USE_REAL_API;
    } else {
      process.env.USE_REAL_API = originalUseRealApi;
    }
  });

  it("preserva los centavos exactos en catálogo, detalle, favoritos, carrito y snapshots", async () => {
    const catalogo = await obtenerCatalogo({ page: 1, limit: 12 });
    const detalle = await obtenerDetallePerfume("prod_decimal_1");
    const favoritos = await obtenerProductosFavoritos(["prod_decimal_1"]);
    const carrito = await obtenerProductosCarrito(["prod_decimal_1"]);
    const snapshots = await obtenerSnapshotsProductos(["prod_decimal_1"]);

    expect(catalogo.items[0].precio).toBe(145055);
    expect(detalle.precio).toBe(145055);
    expect(favoritos[0].precio).toBe(145055);
    expect(carrito[0].precio).toBe(145055);
    expect(snapshots.get("prod_decimal_1")?.precioCentavos).toBe(145055);
  });
});
