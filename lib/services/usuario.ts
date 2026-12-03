import { RolUsuario } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Garantiza que el usuario autenticado exista en la tabla local `Usuario`
 * con rol por defecto `USER`. Uso exclusivo de capa servidor.
 */
export async function asegurarUsuario(userId: string) {
  try {
    return await prisma.usuario.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        rol: RolUsuario.USER,
      },
    });
  } catch (error) {
    console.error("Error en asegurarUsuario:", error);
    return await prisma.usuario.findUnique({
      where: { id: userId },
    });
  }
}
