import {
  badRequest,
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { serializeFocusSession } from "@/lib/serializers";
import { updateFocusSessionSchema } from "@/features/focus/schemas";
import {
  deleteFocusSession,
  updateFocusSession,
} from "@/features/focus/service";

interface FocusSessionRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: FocusSessionRouteContext,
) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = updateFocusSessionSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const session = await updateFocusSession(id, result.data);
    return ok(serializeFocusSession(session));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: FocusSessionRouteContext,
) {
  try {
    const { id } = await context.params;
    await deleteFocusSession(id);
    return noContent();
  } catch (error) {
    return handleApiError(error);
  }
}
