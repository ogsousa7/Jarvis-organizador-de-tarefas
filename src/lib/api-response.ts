import { Prisma } from "@prisma/client";
import { unstable_rethrow } from "next/navigation";
import type { ZodError } from "zod";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";

export function ok<T>(data: T): Response {
  return Response.json(data, { status: 200 });
}

export function created<T>(data: T): Response {
  return Response.json(data, { status: 201 });
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function badRequest(
  details?: ZodError["issues"],
  message = "Dados inválidos",
): Response {
  if (details) {
    return Response.json({ error: message, details }, { status: 400 });
  }
  return Response.json({ error: message }, { status: 400 });
}

export function notFound(message: string): Response {
  return Response.json({ error: message }, { status: 404 });
}

export function conflict(message: string): Response {
  return Response.json({ error: message }, { status: 409 });
}

export function internalError(): Response {
  return Response.json({ error: "Erro interno" }, { status: 500 });
}

export type ParsedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; response: Response };

export async function parseJsonBody(request: Request): Promise<ParsedJsonResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: badRequest(undefined, "Corpo da requisição JSON inválido"),
    };
  }
}

export function handleApiError(error: unknown): Response {
  unstable_rethrow(error);

  if (error instanceof NotFoundError) {
    return notFound(error.message);
  }

  if (error instanceof ConflictError) {
    return conflict(error.message);
  }

  if (error instanceof ValidationError) {
    return badRequest(undefined, error.message);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return conflict("Já existe um registro com esses dados");
    }
    if (error.code === "P2025") {
      return notFound("Registro não encontrado");
    }
    if (error.code === "P2003") {
      return badRequest(undefined, "Referência inválida");
    }
  }

  console.error("[API Error]", error);
  return internalError();
}
