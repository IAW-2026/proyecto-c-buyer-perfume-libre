import { vi } from "vitest";

// Helper para crear métodos estándar de modelo Prisma mockeados
function crearMetodosModeloMock() {
  return {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    count: vi.fn(),
    aggregate: vi.fn(),
    groupBy: vi.fn(),
  };
}

export type MockModel = ReturnType<typeof crearMetodosModeloMock>;

export interface PrismaMock {
  usuario: MockModel;
  direccion: MockModel;
  carrito: MockModel;
  ordenCompra: MockModel;
  itemOrdenCompra: MockModel;
  resenaProducto: MockModel;
  resenaVendedor: MockModel;
  resumenProductoIA: MockModel;
  favorito: MockModel;
  $transaction: ReturnType<typeof vi.fn>;
  $queryRaw: ReturnType<typeof vi.fn>;
  $executeRaw: ReturnType<typeof vi.fn>;
}

export const prismaMock: PrismaMock = {
  usuario: crearMetodosModeloMock(),
  direccion: crearMetodosModeloMock(),
  carrito: crearMetodosModeloMock(),
  ordenCompra: crearMetodosModeloMock(),
  itemOrdenCompra: crearMetodosModeloMock(),
  resenaProducto: crearMetodosModeloMock(),
  resenaVendedor: crearMetodosModeloMock(),
  resumenProductoIA: crearMetodosModeloMock(),
  favorito: crearMetodosModeloMock(),
  // Por defecto $transaction ejecuta el callback pasándole el mismo prismaMock
  $transaction: vi.fn().mockImplementation(async (arg: unknown) => {
    if (typeof arg === "function") {
      return await arg(prismaMock);
    }
    if (Array.isArray(arg)) {
      return await Promise.all(arg);
    }
    return arg;
  }),
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
};

/**
 * Limpia y restablece todos los mocks de Prisma entre tests.
 */
export function resetPrismaMock() {
  const models = [
    prismaMock.usuario,
    prismaMock.direccion,
    prismaMock.carrito,
    prismaMock.ordenCompra,
    prismaMock.itemOrdenCompra,
    prismaMock.resenaProducto,
    prismaMock.resenaVendedor,
    prismaMock.resumenProductoIA,
    prismaMock.favorito,
  ];

  for (const model of models) {
    for (const fn of Object.values(model)) {
      fn.mockReset();
    }
  }

  prismaMock.$transaction.mockReset();
  // Restablecer comportamiento base de $transaction
  prismaMock.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === "function") {
      return await arg(prismaMock);
    }
    if (Array.isArray(arg)) {
      return await Promise.all(arg);
    }
    return arg;
  });

  prismaMock.$queryRaw.mockReset();
  prismaMock.$executeRaw.mockReset();
}
