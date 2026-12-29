import {
  badRequest,
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { serializeCard } from "@/lib/serializers";
import { updateCardSchema } from "@/features/cards/schemas";
import {
  deleteCard,
  getCardById,
  updateCard,
} from "@/features/cards/service";

interface CardRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: CardRouteContext) {
  try {
    const { id } = await context.params;
    const card = await getCardById(id);
    return ok(serializeCard(card));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: CardRouteContext) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = updateCardSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const card = await updateCard(id, result.data);
    return ok(serializeCard(card));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: CardRouteContext) {
  try {
    const { id } = await context.params;
    await deleteCard(id);
    return noContent();
  } catch (error) {
    return handleApiError(error);
  }
}
