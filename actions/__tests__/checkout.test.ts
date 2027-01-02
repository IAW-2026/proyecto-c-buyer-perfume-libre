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
const mockObtenerCotizacionesEnvio = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    obtenerSnapshotsProductos: (ids: string[]) => mockObtenerSnapshotsProductos(ids),
    obtenerCotizacionesEnvio: (cp: string, calle: string) =>
      mockObtenerCotizacionesEnvio(cp, calle),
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
    mockObtenerCotizacionesEnvio.mockReset();
    mockObtenerCotizacionesEnvio.mockResolvedValue([
      {
        operador: "Andreani",
        tipo_servicio: "Estandar",
        precio: 3500,
        demora_dias: 3,
      },
      {
        operador: "Correo Argentino",
        tipo_servicio: "Clásico",
        precio: 3500,
        demora_dias: 5,
      },
    ]);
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

    it("rechaza la orden si contiene productos de distintos vendedores", async () => {
      mockUser("comprador_123");
      prismaMock.direccion.findFirst.mockResolvedValue(crearDireccionFixture());
      prismaMock.carrito.findMany.mockResolvedValue([
        crearItemCarritoFixture({ productoId: "prod_1", cantidad: 1 }),
        crearItemCarritoFixture({ productoId: "prod_2", cantidad: 1 }),
      ]);

      const mapa = new Map();
      mapa.set(
        "prod_1",
        crearSnapshotProductoFixture({
          id: "prod_1",
          vendedor: "Carolina Herrera Store",
          vendedorClerkId: "seller_1",
          precioCentavos: 14500000,
        }),
      );
      mapa.set(
        "prod_2",
        crearSnapshotProductoFixture({
          id: "prod_2",
          vendedor: "Versace Boutique",
          vendedorClerkId: "seller_2",
          precioCentavos: 9500000,
        }),
      );
      mockObtenerSnapshotsProductos.mockResolvedValue(mapa);

      const resultado = await iniciarProcesamientoCompra({
        ...inputCheckoutValido,
        productosIds: ["prod_1", "prod_2"],
      });

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("CONFLICT");
      expect(resultado.error?.message).toMatch(/único vendedor/i);
      expect(prismaMock.ordenCompra.create).not.toHaveBeenCalled();
    });

    it("ignora el precio de envío enviado por el cliente y recalcula con la cotización del servidor", async () => {
      const userId = "comprador_manipulador";
      mockUser(userId);

      prismaMock.direccion.findFirst.mockResolvedValue(
        crearDireccionFixture({ id: "dir_test_123", usuarioId: userId }),
      );
      prismaMock.carrito.findMany.mockResolvedValue([
        crearItemCarritoFixture({
          usuarioId: userId,
          productoId: "prod_sauvage_100",
          cantidad: 1,
        }),
      ]);

      const mapa = new Map();
      mapa.set(
        "prod_sauvage_100",
        crearSnapshotProductoFixture({
          id: "prod_sauvage_100",
          precioCentavos: 18500000,
        }),
      );
      mockObtenerSnapshotsProductos.mockResolvedValue(mapa);
      prismaMock.ordenCompra.create.mockResolvedValue({ id: "orden_segura_1" });

      await expect(
        iniciarProcesamientoCompra({
          ...inputCheckoutValido,
          datosEnvio: {
            operador: "Correo Argentino",
            tipo_servicio: "Clásico",
            precio: 0, // intento de envío gratis desde el cliente
            demora_dias: 1,
          },
        }),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(prismaMock.ordenCompra.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            costoEnvio: 350000,
            demoraDias: 5,
            total: 18500000 + 350000,
          }),
        }),
      );
    });

    it("rechaza si el método de envío no existe en las cotizaciones del servidor", async () => {
      mockUser("comprador_123");
      prismaMock.direccion.findFirst.mockResolvedValue(crearDireccionFixture());
      prismaMock.carrito.findMany.mockResolvedValue([
        crearItemCarritoFixture({ productoId: "prod_sauvage_100", cantidad: 1 }),
      ]);

      const mapa = new Map();
      mapa.set(
        "prod_sauvage_100",
        crearSnapshotProductoFixture({
          id: "prod_sauvage_100",
          precioCentavos: 18500000,
        }),
      );
      mockObtenerSnapshotsProductos.mockResolvedValue(mapa);

      const resultado = await iniciarProcesamientoCompra({
        ...inputCheckoutValido,
        datosEnvio: {
          operador: "EnvioInventado",
          tipo_servicio: "Gratis",
          precio: 0,
        },
      });

      expect(resultado.success).toBe(false);
      expect(resultado.error?.code).toBe("VALIDATION_ERROR");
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

    it("en compra directa respeta cantidadDirecta seleccionada (por ej. 3) al calcular total y crear items", async () => {
      const userId = "comprador_directo_multi";
      mockUser(userId);

      prismaMock.direccion.findFirst.mockResolvedValue(
        crearDireccionFixture({ id: "dir_test_123", usuarioId: userId }),
      );

      const snapshot = crearSnapshotProductoFixture({
        id: "prod_sauvage_100",
        precioCentavos: 18500000, // $185.000 por unidad
      });
      const mapa = new Map();
      mapa.set("prod_sauvage_100", snapshot);
      mockObtenerSnapshotsProductos.mockResolvedValue(mapa);

      prismaMock.ordenCompra.create.mockResolvedValue({
        id: "orden_directa_3",
      });

      await expect(
        iniciarProcesamientoCompra({
          ...inputCheckoutValido,
          esCompraDirecta: true,
          cantidadDirecta: 3,
        }),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(prismaMock.carrito.findMany).not.toHaveBeenCalled();
      expect(prismaMock.carrito.deleteMany).not.toHaveBeenCalled();
      expect(prismaMock.ordenCompra.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            total: 18500000 * 3 + 350000,
            items: {
              create: [
                expect.objectContaining({
                  productoId: "prod_sauvage_100",
                  precio: 18500000,
                  cantidad: 3,
                }),
              ],
            },
          }),
        }),
      );
    });

    it("rechaza cantidadDirecta menor a 1 en compra directa", async () => {
      mockUser("comprador_directo_invalido");

      const res = await iniciarProcesamientoCompra({
        ...inputCheckoutValido,
        esCompraDirecta: true,
        cantidadDirecta: 0,
      });

      expect(res.success).toBe(false);
      expect(res.error?.code).toBe("VALIDATION_ERROR");
      expect(prismaMock.ordenCompra.create).not.toHaveBeenCalled();
    });
  });
});
