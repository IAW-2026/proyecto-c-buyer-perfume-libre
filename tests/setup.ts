import { vi, beforeEach } from "vitest";
import { getCurrentAuthSession, resetAuthMock } from "./helpers/auth-mock";
import { prismaMock, resetPrismaMock } from "./helpers/prisma-mock";
import { resetExternalMocks } from "./helpers/external-mocks";

// 1. Mock global de Clerk Server SDK
vi.mock("@clerk/nextjs/server", () => {
  return {
    auth: vi.fn(async () => {
      const session = getCurrentAuthSession();
      return {
        userId: session.userId,
        sessionClaims: session.sessionClaims,
      };
    }),
    currentUser: vi.fn(async () => {
      const session = getCurrentAuthSession();
      if (!session.userId) return null;
      return {
        id: session.userId,
        emailAddresses: [{ emailAddress: "usuario@ejemplo.com" }],
      };
    }),
    clerkClient: vi.fn(() => ({
      users: {
        getUser: vi.fn(async (id: string) => ({ id })),
        updateUserMetadata: vi.fn(),
      },
    })),
  };
});

// 2. Mock global de Prisma Client
vi.mock("@/lib/prisma", () => {
  return {
    prisma: prismaMock,
  };
});

// 3. Mock global de utilidades de Next.js (cache y navegación)
vi.mock("next/cache", () => {
  return {
    revalidatePath: vi.fn(),
    revalidateTag: vi.fn(),
  };
});

vi.mock("next/navigation", () => {
  return {
    redirect: vi.fn((url: string) => {
      const err = new Error("NEXT_REDIRECT");
      // @ts-expect-error simulación de digest de Next.js
      err.digest = `NEXT_REDIRECT;replace;${url};307;`;
      throw err;
    }),
    notFound: vi.fn(() => {
      const err = new Error("NEXT_NOT_FOUND");
      // @ts-expect-error simulación de digest de Next.js
      err.digest = "NEXT_NOT_FOUND";
      throw err;
    }),
    unstable_rethrow: vi.fn(),
  };
});

// 4. Limpieza automática antes de cada test
beforeEach(() => {
  resetAuthMock();
  resetPrismaMock();
  resetExternalMocks();
  vi.clearAllMocks();
});
