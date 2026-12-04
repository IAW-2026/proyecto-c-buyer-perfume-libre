import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "../clerk/route";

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
});
