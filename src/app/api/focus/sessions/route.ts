import { connection, type NextRequest } from "next/server";
import {
  badRequest,
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { serializeFocusSession } from "@/lib/serializers";
import { createFocusSessionSchema } from "@/features/focus/schemas";
import {
  createFocusSession,
  getFocusStats,
  listFocusSessions,
} from "@/features/focus/service";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const rawLimit = request.nextUrl.searchParams.get("limit");
    let limit = 50;

    if (rawLimit !== null && rawLimit.trim() !== "") {
      const parsed = Number(rawLimit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 500) {
        return badRequest(
          undefined,
          "Parâmetro limit inválido. Informe um inteiro entre 1 e 500",
        );
      }
      limit = parsed;
    }

    const [sessions, stats] = await Promise.all([
      listFocusSessions(limit),
      getFocusStats(),
    ]);
    const serialized = sessions.map(serializeFocusSession);

    return ok({
      sessions: serialized,
      stats,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = createFocusSessionSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const session = await createFocusSession(result.data);
    return created(serializeFocusSession(session));
  } catch (error) {
    return handleApiError(error);
  }
}
