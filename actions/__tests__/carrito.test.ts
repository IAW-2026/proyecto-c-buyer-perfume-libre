import { describe, it, expect, beforeEach } from "vitest";
import { agregarAlCarrito } from "../carrito";
import { mockUser, mockUnauthenticated } from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";
import { crearItemCarritoFixture } from "@/tests/helpers/fixtures";

describe("actions/carrito.ts - Agregar al carrito", () => {
  beforeEach(() => {
    mockUnauthenticated();
  });

  it("retorna yaEnCarrito=false cuando se agrega un producto nuevo al carrito", async () => {
    mockUser("user_cart_1");
    prismaMock.carrito.findUnique.mockResolvedValue(null);
    prismaMock.carrito.upsert.mockResolvedValue(
      crearItemCarritoFixture({
        usuarioId: "user_cart_1",
        productoId: "prod_1",
        cantidad: 1,
      }),
    );

    const res = await agregarAlCarrito({ productoId: "prod_1" });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.yaEnCarrito).toBe(false);
      expect(res.data.cantidad).toBe(1);
    }
  });

  it("mantiene cantidad y retorna yaEnCarrito=true si ya existe y se agrega con cantidad=1", async () => {
    mockUser("user_cart_1");
    prismaMock.carrito.findUnique.mockResolvedValue(
      crearItemCarritoFixture({
        id: "item_existente",
        usuarioId: "user_cart_1",
        productoId: "prod_1",
        cantidad: 2,
      }),
    );

    const res = await agregarAlCarrito({ productoId: "prod_1", cantidad: 1 });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual({
        id: "item_existente",
        productoId: "prod_1",
        cantidad: 2,
        yaEnCarrito: true,
      });
    }
    expect(prismaMock.carrito.upsert).not.toHaveBeenCalled();
  });
});
