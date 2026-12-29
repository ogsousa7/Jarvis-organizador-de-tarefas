import { Prisma } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { handleApiError, parseJsonBody } from "./api-response";

describe("api-response helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("parseJsonBody", () => {
    it("faz parse de JSON válido", async () => {
      const request = new Request("http://localhost/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Teste" }),
      });

      const result = await parseJsonBody(request);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data).toEqual({ title: "Teste" });
      }
    });

    it("retorna 400 para JSON malformado", async () => {
      const request = new Request("http://localhost/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{json-invalido",
      });

      const result = await parseJsonBody(request);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(400);
        expect(await result.response.json()).toEqual({
          error: "Corpo da requisição JSON inválido",
        });
      }
    });
  });

  describe("handleApiError", () => {
    it("mapeia NotFoundError, ConflictError e ValidationError para 404, 409 e 400", async () => {
      const notFoundRes = handleApiError(
        new NotFoundError("Recurso não encontrado"),
      );
      expect(notFoundRes.status).toBe(404);
      expect(await notFoundRes.json()).toEqual({
        error: "Recurso não encontrado",
      });

      const conflictRes = handleApiError(new ConflictError("Já existe"));
      expect(conflictRes.status).toBe(409);
      expect(await conflictRes.json()).toEqual({ error: "Já existe" });

      const validationRes = handleApiError(
        new ValidationError("Slug inválido"),
      );
      expect(validationRes.status).toBe(400);
      expect(await validationRes.json()).toEqual({ error: "Slug inválido" });
    });

    it("mapeia PrismaClientKnownRequestError P2002 (409), P2025 (404) e P2003 (400)", async () => {
      const makePrismaError = (code: string) =>
        new Prisma.PrismaClientKnownRequestError("Prisma internal error", {
          code,
          clientVersion: "6.19.3",
        });

      const res2002 = handleApiError(makePrismaError("P2002"));
      expect(res2002.status).toBe(409);
      expect(await res2002.json()).toEqual({
        error: "Já existe um registro com esses dados",
      });

      const res2025 = handleApiError(makePrismaError("P2025"));
      expect(res2025.status).toBe(404);
      expect(await res2025.json()).toEqual({
        error: "Registro não encontrado",
      });

      const res2003 = handleApiError(makePrismaError("P2003"));
      expect(res2003.status).toBe(400);
      expect(await res2003.json()).toEqual({ error: "Referência inválida" });
    });

    it("retorna 500 para erro inesperado sem vazar message nem stack trace", async () => {
      const consoleErrorSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);

      const secretError = new Error("segredo-interno-do-sqlite-12345");
      const response = handleApiError(secretError);

      expect(response.status).toBe(500);
      const rawBody = await response.text();
      expect(JSON.parse(rawBody)).toEqual({ error: "Erro interno" });
      expect(rawBody).not.toContain("segredo-interno-do-sqlite-12345");
      expect(rawBody).not.toContain("api-response.test.ts");
      expect(consoleErrorSpy).toHaveBeenCalledWith("[API Error]", secretError);
    });

    it("relança erros internos de controle de fluxo do Next.js via unstable_rethrow", () => {
      const nextNotFoundError = Object.assign(new Error("NEXT_HTTP_ERROR"), {
        digest: "NEXT_HTTP_ERROR_FALLBACK;404",
      });

      expect(() => handleApiError(nextNotFoundError)).toThrow(
        nextNotFoundError,
      );
    });
  });
});
