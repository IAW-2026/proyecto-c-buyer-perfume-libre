import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { obtenerCatalogo } from "../api";
import { prismaMock } from "@/tests/helpers/prisma-mock";

describe("lib/api.ts - Ordenamiento del catálogo", () => {
  const originalUseRealApi = process.env.USE_REAL_API;

  beforeEach(() => {
    process.env.USE_REAL_API = "false";
    prismaMock.resenaProducto.groupBy.mockResolvedValue([
      { productoId: "5", _avg: { puntuacion: 4.9 } },
      { productoId: "1", _avg: { puntuacion: 4.2 } },
    ]);
  });

  afterEach(() => {
    if (originalUseRealApi === undefined) delete process.env.USE_REAL_API;
    else process.env.USE_REAL_API = originalUseRealApi;
  });

  it("ordena por precio ascendente y descendente correctamente", async () => {
    const asc = await obtenerCatalogo({
      page: 1,
      limit: 5,
      orden: "precio_asc",
    });
    const desc = await obtenerCatalogo({
      page: 1,
      limit: 5,
      orden: "precio_desc",
    });

    for (let i = 1; i < asc.items.length; i++) {
      expect(asc.items[i].precio).toBeGreaterThanOrEqual(
        asc.items[i - 1].precio,
      );
    }
    for (let i = 1; i < desc.items.length; i++) {
      expect(desc.items[i].precio).toBeLessThanOrEqual(
        desc.items[i - 1].precio,
      );
    }
  });

  it("ordena por calificación descendente usando reseñas de DB", async () => {
    const calif = await obtenerCatalogo({
      page: 1,
      limit: 5,
      orden: "calificacion",
    });

    expect(calif.items[0].id).toBe("5");
    expect(calif.items[0].calificacion).toBe(4.9);
    expect(calif.items[1].id).toBe("1");
    expect(calif.items[1].calificacion).toBe(4.2);
  });
});
