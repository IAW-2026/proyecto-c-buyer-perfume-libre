import { describe, it, expect } from "vitest";
import { requireUser, requireAdmin, verificarEsAdmin } from "../guards";
import { UnauthorizedError, ForbiddenError } from "@/lib/errors/domain-errors";
import { RolUsuario } from "@/lib/generated/prisma/enums";
import { mockUser, mockAdmin, mockUnauthenticated } from "@/tests/helpers/auth-mock";
import { prismaMock } from "@/tests/helpers/prisma-mock";

describe("lib/auth/guards.ts - Guardias de Autenticación y Autorización (RBAC)", () => {
  describe("requireUser", () => {
    it("lanza UnauthorizedError si no existe una sesión activa", async () => {
      mockUnauthenticated();

      await expect(requireUser()).rejects.toThrow(UnauthorizedError);
    });

    it("retorna el userId del usuario cuando la sesión está autenticada", async () => {
      mockUser("usr_comprador_123");

      const userId = await requireUser();
      expect(userId).toBe("usr_comprador_123");
    });
  });

  describe("requireAdmin", () => {
    it("lanza UnauthorizedError si la sesión es anónima", async () => {
      mockUnauthenticated();

      await expect(requireAdmin()).rejects.toThrow(UnauthorizedError);
      expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it("autoriza inmediatamente si el claim de sesión indica ADMIN sin consultar la DB", async () => {
      mockAdmin("admin_claim_123");

      const adminId = await requireAdmin();
      expect(adminId).toBe("admin_claim_123");
      // Debe ser rápido por claim sin incurrir en consulta a base de datos
      expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    });

    it("consulta la base de datos si el claim de sesión no tiene rol ADMIN y autoriza si es ADMIN en DB", async () => {
      // Sesión autenticada pero sin claim específico de ADMIN en metadata
      mockUser("admin_db_456", "USER");
      prismaMock.usuario.findUnique.mockResolvedValue({ rol: RolUsuario.ADMIN });

      const adminId = await requireAdmin();
      expect(adminId).toBe("admin_db_456");
      expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
        where: { id: "admin_db_456" },
        select: { rol: true },
      });
    });

    it("lanza ForbiddenError si el usuario tiene rol estándar (USER) en la DB", async () => {
      mockUser("comprador_789", "USER");
      prismaMock.usuario.findUnique.mockResolvedValue({ rol: RolUsuario.USER });

      await expect(requireAdmin()).rejects.toThrow(ForbiddenError);
    });

    it("lanza ForbiddenError si el usuario no existe en la base de datos", async () => {
      mockUser("fantasma_000", "USER");
      prismaMock.usuario.findUnique.mockResolvedValue(null);

      await expect(requireAdmin()).rejects.toThrow(ForbiddenError);
    });
  });

  describe("verificarEsAdmin", () => {
    it("retorna true por claim o por DB y false para USER", async () => {
      await expect(
        verificarEsAdmin("admin_claim", { metadata: { rol: "ADMIN" } }),
      ).resolves.toBe(true);
      expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();

      prismaMock.usuario.findUnique.mockResolvedValueOnce({
        rol: RolUsuario.ADMIN,
      });
      await expect(
        verificarEsAdmin("admin_db", { metadata: { rol: "USER" } }),
      ).resolves.toBe(true);

      prismaMock.usuario.findUnique.mockResolvedValueOnce({
        rol: RolUsuario.USER,
      });
      await expect(verificarEsAdmin("user_comun", null)).resolves.toBe(false);
    });
  });
});
