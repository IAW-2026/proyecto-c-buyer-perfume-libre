import { describe, it, expect, beforeEach } from "vitest";
import {
  obtenerDireccionesUsuario,
  obtenerDireccionPorId,
  eliminarDireccion,
  editarDireccion,
} from "../direcciones";
import { mockUser, mockUnauthenticated } from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";
import { crearDireccionFixture } from "@/tests/helpers/fixtures";
import { revalidatePath } from "next/cache";

describe("actions/direcciones.ts - Soft Delete e Integridad", () => {
  beforeEach(() => {
    mockUnauthenticated();
  });

  it("obtenerDireccionesUsuario filtra direcciones activas (deletedAt: null)", async () => {
    mockUser("user_dir_1");
    prismaMock.direccion.findMany.mockResolvedValue([crearDireccionFixture()]);

    await obtenerDireccionesUsuario();

    expect(prismaMock.direccion.findMany).toHaveBeenCalledWith({
      where: { usuarioId: "user_dir_1", deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
  });

  it("eliminarDireccion realiza soft delete marcando deletedAt en lugar de deleteMany", async () => {
    mockUser("user_dir_1");
    prismaMock.direccion.updateMany.mockResolvedValue({ count: 1 });

    await eliminarDireccion("dir_123");

    expect(prismaMock.direccion.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.direccion.updateMany).toHaveBeenCalledWith({
      where: { id: "dir_123", usuarioId: "user_dir_1", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/checkout/envio");
  });

  it("obtenerDireccionPorId excluye eliminadas por defecto y las incluye si incluirEliminadas=true", async () => {
    mockUser("user_dir_1");
    prismaMock.direccion.findFirst.mockResolvedValue(
      crearDireccionFixture({ id: "dir_123" }),
    );

    await obtenerDireccionPorId("dir_123");
    expect(prismaMock.direccion.findFirst).toHaveBeenLastCalledWith({
      where: { id: "dir_123", usuarioId: "user_dir_1", deletedAt: null },
    });

    await obtenerDireccionPorId("dir_123", { incluirEliminadas: true });
    expect(prismaMock.direccion.findFirst).toHaveBeenLastCalledWith({
      where: { id: "dir_123", usuarioId: "user_dir_1" },
    });
  });

  it("editarDireccion solo modifica direcciones no eliminadas del usuario", async () => {
    mockUser("user_dir_1");
    prismaMock.direccion.updateMany.mockResolvedValue({ count: 1 });

    await editarDireccion("dir_123", {
      calle: "Av. Santa Fe",
      altura: "2000",
      codigoPostal: "1425",
      localidad: "Palermo",
      provincia: "CABA",
      telefono: "1155556666",
      nombreDestinatario: "Juan Pérez",
    });

    expect(prismaMock.direccion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "dir_123", usuarioId: "user_dir_1", deletedAt: null },
      }),
    );
  });
});
