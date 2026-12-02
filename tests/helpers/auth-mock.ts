import { vi } from "vitest";

export interface MockAuthSession {
  userId: string | null;
  sessionClaims: {
    metadata?: {
      rol?: "ADMIN" | "USER" | string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  } | null;
}

let currentSession: MockAuthSession = {
  userId: null,
  sessionClaims: null,
};

/**
 * Simula un usuario no autenticado (anónimo).
 */
export function mockUnauthenticated() {
  currentSession = {
    userId: null,
    sessionClaims: null,
  };
}

/**
 * Simula un usuario estándar autenticado.
 */
export function mockUser(
  userId: string = "user_test_default",
  rol: "USER" | "ADMIN" = "USER",
  extraMetadata: Record<string, unknown> = {},
) {
  currentSession = {
    userId,
    sessionClaims: {
      metadata: {
        rol,
        ...extraMetadata,
      },
    },
  };
  return currentSession;
}

/**
 * Simula un usuario administrador autenticado.
 */
export function mockAdmin(
  adminId: string = "admin_test_default",
  extraMetadata: Record<string, unknown> = {},
) {
  return mockUser(adminId, "ADMIN", extraMetadata);
}

/**
 * Obtiene la sesión simulada actual.
 */
export function getCurrentAuthSession(): MockAuthSession {
  return currentSession;
}

/**
 * Restablece la sesión de autenticación al estado por defecto (no autenticado).
 */
export function resetAuthMock() {
  mockUnauthenticated();
}
