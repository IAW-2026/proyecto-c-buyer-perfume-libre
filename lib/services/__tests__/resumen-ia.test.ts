import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  generarYGuardarResumenIA,
  obtenerResumenYResenas,
  dispararGeneracionResumenBackground,
} from "../resumen-ia";
import { prismaMock } from "@/tests/helpers/prisma-mock";

const mockAfter = vi.fn();
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: (fn: () => void) => mockAfter(fn),
  };
});

const mockGenerateText = vi.fn();
vi.mock("ai", () => ({
  generateText: (...args: unknown[]) => mockGenerateText(...args),
  Output: {
    object: (cfg: unknown) => cfg,
  },
}));

vi.mock("@ai-sdk/groq", () => ({
  groq: vi.fn(() => "mock-groq-model"),
}));

describe("lib/services/resumen-ia.ts - Más de 50 reseñas y next/server after()", () => {
  const originalGroqKey = process.env.GROQ_API_KEY;

  beforeEach(() => {
    process.env.GROQ_API_KEY = "test_groq_key";
    mockAfter.mockReset();
    mockGenerateText.mockReset();
    prismaMock.resenaVendedor.findMany.mockResolvedValue([]);
  });

  afterEach(() => {
    if (originalGroqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalGroqKey;
  });

  it("generarYGuardarResumenIA persiste el total real de reseñas (>50) en resenasProcesadas", async () => {
    const resenas50 = Array.from({ length: 50 }, (_, i) => ({
      id: `res_${i}`,
      productoId: "prod_popular",
      puntuacion: 5,
      comentario: "Excelente fragancia",
      createdAt: new Date("2026-12-01T10:00:00.000Z"),
    }));

    prismaMock.resenaProducto.findMany.mockResolvedValue(resenas50);
    prismaMock.resenaProducto.count.mockResolvedValue(62);
    mockGenerateText.mockResolvedValue({
      output: {
        sentimientoGeneral: "Excelente",
        resumenProducto: "Muy buen aroma y duración.",
        resumenVendedor: "Envío rápido y prolijo.",
      },
    });
    prismaMock.resumenProductoIA.upsert.mockResolvedValue({
      id: "sum_1",
      productoId: "prod_popular",
      resumenProducto: "Muy buen aroma y duración.",
      resumenVendedor: "Envío rápido y prolijo.",
      resenasProcesadas: 62,
      actualizadoEn: new Date(),
    });

    await generarYGuardarResumenIA("prod_popular");

    expect(prismaMock.resumenProductoIA.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ resenasProcesadas: 62 }),
        create: expect.objectContaining({ resenasProcesadas: 62 }),
      }),
    );
  });

  it("obtenerResumenYResenas no re-dispara IA si el producto tiene >55 reseñas pero delta < 5", async () => {
    prismaMock.resumenProductoIA.findUnique.mockResolvedValue({
      id: "sum_1",
      productoId: "prod_popular",
      resumenProducto: "Resumen vigente",
      resumenVendedor: "Buen vendedor",
      resenasProcesadas: 60,
      actualizadoEn: new Date(),
    });
    prismaMock.resenaProducto.findMany.mockResolvedValue([
      {
        id: "res_1",
        productoId: "prod_popular",
        puntuacion: 5,
        comentario: "Genial",
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
      },
    ]);
    prismaMock.resenaProducto.count.mockResolvedValue(62);

    const res = await obtenerResumenYResenas("prod_popular");

    expect(res.resumenIA?.resenasProcesadas).toBe(60);
    expect(mockAfter).not.toHaveBeenCalled();
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it("dispararGeneracionResumenBackground programa la tarea con after() de next/server", async () => {
    await dispararGeneracionResumenBackground("prod_after_test");
    expect(mockAfter).toHaveBeenCalledTimes(1);
    expect(typeof mockAfter.mock.calls[0][0]).toBe("function");
  });
});
