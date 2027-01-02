import { vi } from "vitest";
import { crearSnapshotProductoFixture } from "./fixtures";

/**
 * Mocks de integración para APIs externas (Seller, Shipping, Mercado Pago).
 */

export const mockSellerSnapshots = vi.fn();
export const mockGenerarEnvio = vi.fn();

/**
 * Configura el mock de Seller API para devolver snapshots válidos según los IDs pasados.
 */
export function configurarMockSnapshots(
  productos: Array<ReturnType<typeof crearSnapshotProductoFixture>> = [
    crearSnapshotProductoFixture(),
  ],
) {
  const mapa = new Map<string, ReturnType<typeof crearSnapshotProductoFixture>>();
  for (const p of productos) {
    mapa.set(p.id, p);
  }
  mockSellerSnapshots.mockResolvedValue(mapa);
  return mapa;
}

/**
 * Configura el mock de Shipping API para simular la generación de una guía de envío.
 */
export function configurarMockEnvio(
  envioId: string = "envio_mock_123",
  tracking: string = "TRK-987654",
) {
  const respuesta = {
    id: envioId,
    trackingCode: tracking,
    estado: "PREPARANDO",
  };
  mockGenerarEnvio.mockResolvedValue(respuesta);
  return respuesta;
}

/**
 * Restablece los mocks de microservicios externos.
 */
export function resetExternalMocks() {
  mockSellerSnapshots.mockReset();
  mockGenerarEnvio.mockReset();
}
