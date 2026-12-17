import { auth } from "@clerk/nextjs/server";
import { RolUsuario } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { UnauthorizedError, ForbiddenError } from "@/lib/errors/domain-errors";

export { UnauthorizedError, ForbiddenError };

/**
 * Exige que exista un usuario autenticado.
 * Retorna el `userId` de Clerk.
 */
export async function requireUser(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new UnauthorizedError();
  }
  return userId;
}

/**
 * Determina si un usuario tiene rol de ADMIN comprobando claims de sesión
 * y validando contra la base de datos como fuente de verdad.
 */
export async function verificarEsAdmin(
  userId: string,
  sessionClaims?: { metadata?: { rol?: string } } | null,
): Promise<boolean> {
  if (sessionClaims?.metadata?.rol === "ADMIN") {
    return true;
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: userId },
    select: { rol: true },
  });

  return usuario?.rol === RolUsuario.ADMIN;
}

/**
 * Exige que el usuario autenticado tenga rol de ADMIN.
 * Comprueba claims de sesión y valida contra la base de datos como fuente de verdad.
 * Retorna el `userId` de Clerk.
 */
export async function requireAdmin(): Promise<string> {
  const { userId, sessionClaims } = await auth();
  if (!userId) {
    throw new UnauthorizedError();
  }

  const esAdmin = await verificarEsAdmin(userId, sessionClaims);
  if (!esAdmin) {
    throw new ForbiddenError("Permisos de administrador requeridos");
  }

  return userId;
}
