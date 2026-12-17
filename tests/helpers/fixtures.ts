import { RolUsuario, EstadoOrden } from "@/lib/generated/prisma/enums";

/**
 * Generador de fixtures para pruebas de integración y negocio.
 */

export function crearUsuarioFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "user_test_123",
    email: "usuario@ejemplo.com",
    nombre: "Usuario de Prueba",
    rol: RolUsuario.USER,
    activo: true,
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
    updatedAt: new Date("2026-01-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function crearAdminFixture(overrides: Record<string, unknown> = {}) {
  return crearUsuarioFixture({
    id: "admin_test_123",
    email: "admin@ejemplo.com",
    nombre: "Administrador de Prueba",
    rol: RolUsuario.ADMIN,
    ...overrides,
  });
}

export function crearDireccionFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "dir_test_123",
    usuarioId: "user_test_123",
    calle: "Av. Corrientes",
    altura: "1234",
    codigoPostal: "1043",
    localidad: "San Nicolás",
    provincia: "Buenos Aires",
    telefono: "+54 11 4321-8765",
    nombreDestinatario: "Juan Pérez",
    pisoDepto: "4B",
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
    updatedAt: new Date("2026-01-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function crearItemCarritoFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "cart_item_123",
    usuarioId: "user_test_123",
    productoId: "prod_sauvage_100",
    cantidad: 2,
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
    updatedAt: new Date("2026-01-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function crearOrdenCompraFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "orden_test_123",
    usuarioId: "user_test_123",
    direccionId: "dir_test_123",
    estado: EstadoOrden.PENDIENTE,
    costoEnvio: 350000, // 3500 pesos en centavos
    total: 37000000, // 370.000 pesos en centavos
    pagoId: null,
    envioId: null,
    itemsComprados: 2,
    vendedorId: "seller_oficial",
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
    updatedAt: new Date("2026-01-01T10:00:00.000Z"),
    items: [],
    ...overrides,
  };
}

export function crearItemOrdenCompraFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "item_orden_123",
    ordenCompraId: "orden_test_123",
    productoId: "prod_sauvage_100",
    precio: 18500000, // En centavos
    cantidad: 2,
    nombre: "Sauvage Eau de Parfum",
    marca: "Dior",
    imagenUrl: "https://example.com/sauvage.jpg",
    vendedor: "Fragrance Official",
    ...overrides,
  };
}

export function crearSnapshotProductoFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "prod_sauvage_100",
    nombre: "Sauvage Eau de Parfum",
    marca: "Dior",
    precio: 18500000, // En centavos
    imagenUrl: "https://example.com/sauvage.jpg",
    vendedor: "Fragrance Official",
    vendedorId: "seller_oficial",
    ...overrides,
  };
}
