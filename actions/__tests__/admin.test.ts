import { describe, it, expect } from "vitest";
import {
  obtenerAdminPageData,
  obtenerOrdenes,
  obtenerOrdenesPaginadas,
  obtenerOrdenPorId,
  obtenerUsuariosPaginados,
  actualizarEstadoOrdenAdmin,
  alternarEstadoUsuario,
} from "../admin";
import { actualizarRol } from "../usuario";
import { RolUsuario, EstadoOrden, Prisma } from "@/lib/generated/prisma/client";
import {
  mockUser,
  mockAdmin,
  mockUnauthenticated,
} from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";
import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors/domain-errors";

describe("actions/admin.ts - Seguridad RBAC y Operaciones de Administración", () => {
  describe("Control de Acceso Global (RBAC)", () => {
    it("bloquea llamadas anónimas arrojando UnauthorizedError", async () => {
      mockUnauthenticated();

      await expect(obtenerAdminPageData()).rejects.toThrow(UnauthorizedError);
      await expect(obtenerOrdenes()).rejects.toThrow(UnauthorizedError);
      await expect(obtenerOrdenesPaginadas()).rejects.toThrow(
        UnauthorizedError,
      );
      await expect(obtenerUsuariosPaginados()).rejects.toThrow(
        UnauthorizedError,
      );
      await expect(obtenerOrdenPorId("orden_999")).rejects.toThrow(
        UnauthorizedError,
      );
      await expect(
        actualizarEstadoOrdenAdmin("orden_999", EstadoOrden.ENTREGADO),
      ).rejects.toThrow(UnauthorizedError);
      await expect(
        alternarEstadoUsuario("user_a_banear", false),
      ).rejects.toThrow(UnauthorizedError);
    });

    it("bloquea obtenerAdminPageData si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(obtenerAdminPageData()).rejects.toThrow(ForbiddenError);
      expect(prismaMock.ordenCompra.aggregate).not.toHaveBeenCalled();
    });

    it("bloquea obtenerOrdenes si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(obtenerOrdenes()).rejects.toThrow(ForbiddenError);
      await expect(obtenerOrdenesPaginadas()).rejects.toThrow(ForbiddenError);
      await expect(obtenerUsuariosPaginados()).rejects.toThrow(ForbiddenError);
      expect(prismaMock.ordenCompra.findMany).not.toHaveBeenCalled();
    });

    it("bloquea obtenerOrdenPorId si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(obtenerOrdenPorId("orden_999")).rejects.toThrow(
        ForbiddenError,
      );
      expect(prismaMock.ordenCompra.findUnique).not.toHaveBeenCalled();
    });

    it("bloquea actualizarEstadoOrdenAdmin si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(
        actualizarEstadoOrdenAdmin("orden_999", EstadoOrden.ENTREGADO),
      ).rejects.toThrow(ForbiddenError);
      expect(prismaMock.ordenCompra.update).not.toHaveBeenCalled();
    });

    it("bloquea alternarEstadoUsuario si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(
        alternarEstadoUsuario("user_a_banear", false),
      ).rejects.toThrow(ForbiddenError);
    });

    it("bloquea actualizarRol si el usuario no es ADMIN arrojando ForbiddenError", async () => {
      mockUser("comprador_123", "USER");

      await expect(
        actualizarRol("user_target", RolUsuario.ADMIN),
      ).rejects.toThrow(ForbiddenError);
      expect(prismaMock.usuario.upsert).not.toHaveBeenCalled();
    });
  });

  describe("Operaciones Permitidas para ADMIN", () => {
    it("obtenerAdminPageData calcula métricas agregadas correctamente", async () => {
      mockAdmin("admin");

      // Mock de aggregate (ganancias)
      prismaMock.ordenCompra.aggregate.mockResolvedValue({
        _sum: { total: 1000000 }, // 1.000.000 centavos -> comisión 10% = 100.000
      });

      // Mock de cantidad de órdenes
      prismaMock.ordenCompra.count.mockResolvedValue(42);

      // Mock de cantidad de usuarios activos
      prismaMock.usuario.count.mockResolvedValue(15);

      const ahora = new Date();
      const anioPasadoMismoMes = new Date(
        ahora.getFullYear() - 1,
        ahora.getMonth(),
        10,
      );

      // Mock de gráfico de ventas: incluye una orden de hace 1 año que NO debe sumarse al mes actual
      prismaMock.ordenCompra.findMany.mockResolvedValue([
        { createdAt: ahora, total: 500000 },
        { createdAt: anioPasadoMismoMes, total: 900000 },
      ]);

      const data = await obtenerAdminPageData();

      expect(data).not.toBeNull();
      expect(data?.ganancia).toBe(100000);
      expect(data?.ordenes).toBe(42);
      expect(data?.usuarios).toBe(15);
      expect(Array.isArray(data?.grafico)).toBe(true);
      expect(data?.grafico).toHaveLength(6);
      expect(data?.grafico[5].ventas).toBe(50000);

      expect(prismaMock.ordenCompra.aggregate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            estado: {
              notIn: [EstadoOrden.PENDIENTE, EstadoOrden.CANCELADO],
            },
          },
        }),
      );
    });

    it("obtenerOrdenes y obtenerOrdenesPaginadas ignoran estados inválidos o 'Todos' sin romper Prisma", async () => {
      mockAdmin("admin");
      prismaMock.ordenCompra.count.mockResolvedValue(0);
      prismaMock.ordenCompra.findMany.mockResolvedValue([]);

      await obtenerOrdenes({ estado: "Todos" });
      await obtenerOrdenesPaginadas({ estado: "ESTADO_INVALIDO" });

      expect(prismaMock.ordenCompra.findMany).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: {},
        }),
      );
      expect(prismaMock.ordenCompra.findMany).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: {},
        }),
      );
    });

    it("obtenerOrdenes filtra por texto y estado cuando se especifican", async () => {
      mockAdmin("admin");

      const ordenesMock = [
        { id: "orden_abc_1", estado: EstadoOrden.PAGADO, total: 50000 },
      ];
      prismaMock.ordenCompra.findMany.mockResolvedValue(ordenesMock);

      const res = await obtenerOrdenes({
        q: "abc",
        estado: "PAGADO",
        limit: 10,
        offset: 0,
      });

      expect(res).toEqual(ordenesMock);
      expect(prismaMock.ordenCompra.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          skip: 0,
          where: expect.objectContaining({
            estado: EstadoOrden.PAGADO,
          }),
        }),
      );
    });

    it("obtenerOrdenesPaginadas retorna total, page, totalPaginas y ajusta página fuera de rango", async () => {
      mockAdmin("admin");

      const ordenesMock = [
        { id: "orden_11", estado: EstadoOrden.PAGADO, total: 50000 },
      ];
      prismaMock.ordenCompra.count.mockResolvedValue(25);
      prismaMock.ordenCompra.findMany.mockResolvedValue(ordenesMock);

      const res = await obtenerOrdenesPaginadas({
        q: "ord",
        page: 10,
        limit: 10,
      });

      expect(res).toEqual({
        ordenes: ordenesMock,
        total: 25,
        page: 3,
        limit: 10,
        totalPaginas: 3,
      });
      expect(prismaMock.ordenCompra.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          skip: 20,
        }),
      );
    });

    it("obtenerUsuariosPaginados consulta Clerk con limit/offset y mapea usuarios", async () => {
      mockAdmin("admin");
      const client = await clerkClient();
      const getUserListMock = client.users.getUserList as ReturnType<
        typeof import("vitest").vi.fn
      >;

      getUserListMock.mockResolvedValueOnce({
        data: [
          {
            id: "user_1",
            firstName: "Ana",
            lastName: "Pérez",
            emailAddresses: [{ emailAddress: "ana@test.com" }],
            imageUrl: "https://img.test/ana.jpg",
            createdAt: 1700000000000,
            banned: false,
          },
        ],
        totalCount: 15,
      });

      const res = await obtenerUsuariosPaginados({ page: 2, limit: 10 });

      expect(getUserListMock).toHaveBeenCalledWith({
        limit: 10,
        offset: 10,
        orderBy: "-created_at",
      });
      expect(res).toEqual({
        usuarios: [
          {
            id: "user_1",
            nombre: "Ana Pérez",
            email: "ana@test.com",
            imagenUrl: "https://img.test/ana.jpg",
            fechaRegistro: 1700000000000,
            estaBaneado: false,
          },
        ],
        total: 15,
        page: 2,
        limit: 10,
        totalPaginas: 2,
      });
    });

    it("obtenerOrdenPorId recupera la orden junto con los datos de dirección de envío", async () => {
      mockAdmin("admin");

      const ordenMock = {
        id: "orden_123",
        direccionId: "dir_456",
        items: [
          { id: "item_1", productoId: "prod_1", precio: 1000, cantidad: 1 },
        ],
      };
      const direccionMock = {
        localidad: "CABA",
        provincia: "Buenos Aires",
        codigoPostal: "1000",
        telefono: "1122334455",
      };

      prismaMock.ordenCompra.findUnique.mockResolvedValue(ordenMock);
      prismaMock.direccion.findUnique.mockResolvedValue(direccionMock);

      const res = await obtenerOrdenPorId("orden_123");

      expect(res.orden).toEqual(ordenMock);
      expect(res.direccion).toEqual(direccionMock);
    });

    it("actualizarEstadoOrdenAdmin persiste el nuevo estado y revalida las rutas de admin y comprador", async () => {
      mockAdmin("admin");
      prismaMock.ordenCompra.update.mockResolvedValue({
        id: "orden_123",
        estado: EstadoOrden.ENTREGADO,
      });

      const res = await actualizarEstadoOrdenAdmin(
        "orden_123",
        EstadoOrden.ENTREGADO,
      );

      expect(res.success).toBe(true);
      expect(prismaMock.ordenCompra.update).toHaveBeenCalledWith({
        where: { id: "orden_123" },
        data: { estado: EstadoOrden.ENTREGADO },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/admin/ordenes/orden_123");
      expect(revalidatePath).toHaveBeenCalledWith("/admin/ordenes");
      expect(revalidatePath).toHaveBeenCalledWith("/compras");
      expect(revalidatePath).toHaveBeenCalledWith("/compras/orden_123");
    });

    it("actualizarEstadoOrdenAdmin valida parámetros con Zod y rechaza estados u IDs inválidos", async () => {
      mockAdmin("admin");

      const resIdInvalido = await actualizarEstadoOrdenAdmin(
        "   ",
        EstadoOrden.PAGADO,
      );
      expect(resIdInvalido.success).toBe(false);
      expect(prismaMock.ordenCompra.update).not.toHaveBeenCalled();

      const resEstadoInvalido = await actualizarEstadoOrdenAdmin(
        "orden_123",
        "ESTADO_INEXISTENTE" as EstadoOrden,
      );
      expect(resEstadoInvalido.success).toBe(false);
      expect(prismaMock.ordenCompra.update).not.toHaveBeenCalled();
    });

    it("actualizarEstadoOrdenAdmin permite transiciones arbitrarias y maneja órdenes inexistentes (P2025)", async () => {
      mockAdmin("admin");
      prismaMock.ordenCompra.update.mockResolvedValue({
        id: "orden_123",
        estado: EstadoOrden.PENDIENTE,
      });

      const resArbitrario = await actualizarEstadoOrdenAdmin(
        "orden_123",
        EstadoOrden.PENDIENTE,
      );
      expect(resArbitrario).toEqual({
        success: true,
        estado: EstadoOrden.PENDIENTE,
      });

      prismaMock.ordenCompra.update.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError("Record not found", {
          code: "P2025",
          clientVersion: "7.8.0",
        }),
      );

      const resNoEncontrada = await actualizarEstadoOrdenAdmin(
        "orden_inexistente",
        EstadoOrden.CANCELADO,
      );
      expect(resNoEncontrada).toEqual({
        success: false,
        error: "La orden no fue encontrada",
      });
    });

    it("alternarEstadoUsuario suspende al usuario en Clerk y revalida el panel", async () => {
      mockAdmin("admin");
      const client = await clerkClient();

      // Probar banear (estaBaneado actual = false -> pasa a banear)
      const res = await alternarEstadoUsuario("user_a_banear", false);

      expect(res.success).toBe(true);
      expect(client.users.banUser).toHaveBeenCalledWith("user_a_banear");
      expect(revalidatePath).toHaveBeenCalledWith("/admin/usuarios");
    });
  });
});
