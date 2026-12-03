import { describe, it, expect, vi, beforeEach } from "vitest";
import * as checkoutActions from "../checkout";
import {
  iniciarProcesamientoCompra,
  obtenerOrdenDeUsuario,
  vaciarCarrito,
} from "../checkout";
import { EstadoOrden } from "@/lib/generated/prisma/client";
import { mockUser, mockUnauthenticated } from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";
import {
  crearDireccionFixture,
  crearItemCarritoFixture,
  crearSnapshotProductoFixture,
} from "@/tests/helpers/fixtures";
import {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
} from "@/lib/errors/domain-errors";

// Mock de funciones de lib/api
const mockObtenerSnapshotsProductos = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    obtenerSnapshotsProductos: (ids: string[]) => mockObtenerSnapshotsProductos(ids),
  };
});

describe("actions/checkout.ts - Flujo de Compra, IDOR y Transaccionalidad", () => {
  const inputCheckoutValido = {
    direccionId: "dir_test_123",
    datosEnvio: {
      operador: "Andreani",
      tipo_servicio: "Estandar",
      precio: 3500, // 3500 pesos -> 350.000 centavos
      demora_dias: 3,
    },
    productosIds: ["prod_sauvage_100"],
    esCompraDirecta: false,
  };

  beforeEach(() => {
    mockObtenerSnapshotsProductos.mockReset();
  });

  describe("Seguridad y Control de Acceso (IDOR)", () => {
    it("rechaza la compra si el usuario no está autenticado", async () => {
      mockUnauthenticated();

      const resultado = await iniciarProcesamientoCompra(inputCheckoutValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("UNAUTHORIZED");
      expect(prismaMock.ordenCompra.create).not.toHaveBeenCalled();
    });

    it("previene IDOR: rechaza si la dirección pertenece a otro usuario", async () => {
      mockUser("comprador_legitimo");

      // La dirección no se encuentra asociada a este usuario
      prismaMock.direccion.findFirst.mockResolvedValue(null);

      const resultado = await iniciarProcesamientoCompra(inputCheckoutValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("NOT_FOUND");
      expect(resultado.error?.message).toMatch(/Dirección/);
      expect(prismaMock.ordenCompra.create).not.toHaveBeenCalled();
    });

    it("obtenerOrdenDeUsuario previene IDOR al filtrar estrictamente por usuarioId", async () => {
      mockUser("usuario_victima");

      // Si intenta consultar una orden que pertenece a otro usuario, findFirst devuelve null
      prismaMock.ordenCompra.findFirst.mockResolvedValue(null);

      await expect(
        obtenerOrdenDeUsuario("orden_ajena_999", EstadoOrden.PENDIENTE),
      ).rejects.toThrow(NotFoundError);

      expect(prismaMock.ordenCompra.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: "orden_ajena_999",
            usuarioId: "usuario_victima",
          }),
        }),
      );
    });

    it("vaciarCarrito rechaza peticiones no autenticadas o de terceros sin rol ADMIN", async () => {
      mockUnauthenticated();
      await expect(vaciarCarrito("user_victima")).rejects.toThrow(UnauthorizedError);

      mockUser("user_atacante", "USER");
      prismaMock.usuario.findUnique.mockResolvedValue({ rol: "USER" });
      await expect(vaciarCarrito("user_victima")).rejects.toThrow(ForbiddenError);
      expect(prismaMock.carrito.deleteMany).not.toHaveBeenCalled();
    });

    it("no expone funciones internas sensibles como Server Actions públicas", () => {
      const exportsPublicos = Object.keys(checkoutActions);
      expect(exportsPublicos).not.toContain("aprobarOrden");
      expect(exportsPublicos).not.toContain("rechazarOrden");
      expect(exportsPublicos).not.toContain("actualizarEstadoEnvio");
      expect(exportsPublicos).not.toContain("actualizarOrden");
      expect(exportsPublicos).not.toContain("obtenerOrden");
      expect(exportsPublicos).not.toContain("verDetallesOrden");
      expect(exportsPublicos).not.toContain("obtenerItemsOrdenParaSeller");
      expect(exportsPublicos).not.toContain("obtenerEstadoOrden");
    });
  });

  describe("Validaciones de Negocio en Checkout", () => {
    it("rechaza si los productos ya no se encuentran en el carrito", async () => {
      mockUser("comprador_123");
      prismaMock.direccion.findFirst.mockResolvedValue(crearDireccionFixture());

      // Carrito vacío
      prismaMock.carrito.findMany.mockResolvedValue([]);

      const resultado = await iniciarProcesamientoCompra(inputCheckoutValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("CONFLICT");
      expect(resultado.error?.message).toMatch(/carrito/i);
    });

    it("rechaza la compra si un producto no tiene precio reportado en Seller API", async () => {
      mockUser("comprador_123");
      prismaMock.direccion.findFirst.mockResolvedValue(crearDireccionFixture());
      prismaMock.carrito.findMany.mockResolvedValue([
        crearItemCarritoFixture({ productoId: "prod_sin_precio" }),
      ]);

      // Snapshot con precio 0 o ausente
      const mapaInvalido = new Map();
      mapaInvalido.set("prod_sin_precio", {
        ...crearSnapshotProductoFixture({ id: "prod_sin_precio" }),
        precioCentavos: 0,
      });
      mockObtenerSnapshotsProductos.mockResolvedValue(mapaInvalido);

      const resultado = await iniciarProcesamientoCompra({
        ...inputCheckoutValido,
        productosIds: ["prod_sin_precio"],
      });

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("CONFLICT");
      expect(resultado.error?.message).toMatch(/no tiene un precio válido disponible/i);
      expect(prismaMock.ordenCompra.create).not.toHaveBeenCalled();
    });
  });

  describe("Transaccionalidad Atómica y Creación de Orden", () => {
    it("crea la orden con snapshots inmutables y vacía el carrito atómicamente", async () => {
      const userId = "comprador_123";
      mockUser(userId);

      prismaMock.direccion.findFirst.mockResolvedValue(
        crearDireccionFixture({ id: "dir_test_123", usuarioId: userId }),
      );

      prismaMock.carrito.findMany.mockResolvedValue([
        crearItemCarritoFixture({
          usuarioId: userId,
          productoId: "prod_sauvage_100",
          cantidad: 2,
        }),
      ]);

      const snapshotValido = crearSnapshotProductoFixture({
        id: "prod_sauvage_100",
        nombre: "Sauvage Dior",
        precioCentavos: 18500000, // 185.000 pesos por unidad
      });
      const mapaSnapshots = new Map();
      mapaSnapshots.set("prod_sauvage_100", snapshotValido);
      mockObtenerSnapshotsProductos.mockResolvedValue(mapaSnapshots);

      const ordenCreadaMock = {
        id: "orden_generada_777",
        total: 18500000 * 2 + 350000,
      };
      prismaMock.ordenCompra.create.mockResolvedValue(ordenCreadaMock);

      // Iniciar procesamiento (relanzará redirect)
      await expect(
        iniciarProcesamientoCompra(inputCheckoutValido),
      ).rejects.toThrow("NEXT_REDIRECT");

      // 1. Verificar transacción atómica invocada
      expect(prismaMock.$transaction).toHaveBeenCalled();

      // 2. Verificar que se haya creado la orden con los datos de snapshot congelados
      expect(prismaMock.ordenCompra.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            usuarioId: userId,
            direccionId: "dir_test_123",
            costoEnvio: 350000,
            total: 37350000, // (185.000 * 2) + 3.500 en centavos
            items: {
              create: [
                expect.objectContaining({
                  productoId: "prod_sauvage_100",
                  nombre: "Sauvage Dior",
                  precio: 18500000,
                  cantidad: 2,
                }),
              ],
            },
          }),
        }),
      );

      // 3. Verificar que se eliminaron del carrito los productos comprados
      expect(prismaMock.carrito.deleteMany).toHaveBeenCalledWith({
        where: {
          usuarioId: userId,
          productoId: { in: ["prod_sauvage_100"] },
        },
      });
    });

    it("no vacía el carrito en compra directa (esCompraDirecta = true)", async () => {
      const userId = "comprador_directo";
      mockUser(userId);

      prismaMock.direccion.findFirst.mockResolvedValue(
        crearDireccionFixture({ id: "dir_test_123", usuarioId: userId }),
      );

      const snapshot = crearSnapshotProductoFixture({
        id: "prod_sauvage_100",
        precioCentavos: 18500000,
      });
      const mapa = new Map();
      mapa.set("prod_sauvage_100", snapshot);
      mockObtenerSnapshotsProductos.mockResolvedValue(mapa);

      prismaMock.ordenCompra.create.mockResolvedValue({ id: "orden_directa_1" });

      await expect(
        iniciarProcesamientoCompra({
          ...inputCheckoutValido,
          esCompraDirecta: true,
        }),
      ).rejects.toThrow("NEXT_REDIRECT");

      // No debe consultar ni vaciar el carrito
      expect(prismaMock.carrito.findMany).not.toHaveBeenCalled();
      expect(prismaMock.carrito.deleteMany).not.toHaveBeenCalled();
      expect(prismaMock.ordenCompra.create).toHaveBeenCalled();
    });
  });
});
