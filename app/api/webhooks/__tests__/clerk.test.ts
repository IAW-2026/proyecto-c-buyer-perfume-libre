import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "../clerk/route";
import { prismaMock } from "@/tests/helpers/prisma-mock";

const mockVerify = vi.fn();
vi.mock("svix", () => ({
  Webhook: vi.fn().mockImplementation(() => ({
    verify: (body: string, headers: Record<string, string>) =>
      mockVerify(body, headers),
  })),
}));

const mockHeaders = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (key: string) => mockHeaders.get(key) ?? null,
  }),
}));

describe("app/api/webhooks/clerk/route.ts - Verificación con cuerpo crudo", () => {
  const originalSigningSecret = process.env.SIGNING_SECRET;

  beforeEach(() => {
    mockVerify.mockReset();
    mockHeaders.clear();
    mockHeaders.set("svix-id", "msg_123");
    mockHeaders.set("svix-timestamp", "1700000000");
    mockHeaders.set("svix-signature", "v1,firma_valida");
    process.env.SIGNING_SECRET = "whsec_test_clerk_secret";
  });

  afterEach(() => {
    if (originalSigningSecret === undefined) delete process.env.SIGNING_SECRET;
    else process.env.SIGNING_SECRET = originalSigningSecret;
  });

  it("pasa el texto crudo exacto a svix.verify sin re-serializar el JSON", async () => {
    const rawBodyWithCustomSpacing =
      '{\n  "type": "user.updated",\n  "data": { "id": "user_abc", "public_metadata": { "rol": "USER" } }\n}';

    mockVerify.mockReturnValue(JSON.parse(rawBodyWithCustomSpacing));

    const req = new Request("http://localhost/api/webhooks/clerk", {
      method: "POST",
      body: rawBodyWithCustomSpacing,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockVerify).toHaveBeenCalledWith(rawBodyWithCustomSpacing, {
      "svix-id": "msg_123",
      "svix-timestamp": "1700000000",
      "svix-signature": "v1,firma_valida",
    });
  });

  it("responde 400 si el cuerpo está vacío", async () => {
    const req = new Request("http://localhost/api/webhooks/clerk", {
      method: "POST",
      body: "",
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it("al recibir user.deleted sin órdenes elimina el usuario con deleteMany", async () => {
    const rawBody = JSON.stringify({
      type: "user.deleted",
      data: { id: "user_sin_ordenes" },
    });
    mockVerify.mockReturnValue(JSON.parse(rawBody));
    prismaMock.ordenCompra.count.mockResolvedValue(0);
    prismaMock.usuario.deleteMany.mockResolvedValue({ count: 1 });

    const res = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body: rawBody,
      }),
    );

    expect(res.status).toBe(200);
    expect(prismaMock.usuario.deleteMany).toHaveBeenCalledWith({
      where: { id: "user_sin_ordenes" },
    });
  });

  it("al recibir user.deleted con órdenes históricas aplica soft delete y conserva órdenes", async () => {
    const rawBody = JSON.stringify({
      type: "user.deleted",
      data: { id: "user_con_ordenes" },
    });
    mockVerify.mockReturnValue(JSON.parse(rawBody));
    prismaMock.ordenCompra.count.mockResolvedValue(3);

    const res = await POST(
      new Request("http://localhost/api/webhooks/clerk", {
        method: "POST",
        body: rawBody,
      }),
    );

    expect(res.status).toBe(200);
    expect(prismaMock.usuario.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.carrito.deleteMany).toHaveBeenCalledWith({
      where: { usuarioId: "user_con_ordenes" },
    });
    expect(prismaMock.favorito.deleteMany).toHaveBeenCalledWith({
      where: { usuarioId: "user_con_ordenes" },
    });
    expect(prismaMock.direccion.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: "user_con_ordenes", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
    expect(prismaMock.usuario.updateMany).toHaveBeenCalledWith({
      where: { id: "user_con_ordenes" },
      data: { deletedAt: expect.any(Date) },
    });
  });
});
