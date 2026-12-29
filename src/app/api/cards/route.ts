import type { NextRequest } from "next/server";
import {
  badRequest,
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { serializeCard } from "@/lib/serializers";
import { cardFiltersSchema, createCardSchema } from "@/features/cards/schemas";
import { createCard, listCards } from "@/features/cards/service";

function getOptionalQueryParam(
  searchParams: URLSearchParams,
  key: string,
): string | undefined {
  const value = searchParams.get(key)?.trim();
  return value && value.length > 0 ? value : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawFilters = {
      search: getOptionalQueryParam(searchParams, "search"),
      categoryId: getOptionalQueryParam(searchParams, "categoryId"),
      goalId: getOptionalQueryParam(searchParams, "goalId"),
      tag: getOptionalQueryParam(searchParams, "tag"),
      status: getOptionalQueryParam(searchParams, "status"),
    };

    const result = cardFiltersSchema.safeParse(rawFilters);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const cards = await listCards(result.data);
    return ok(cards.map(serializeCard));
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

    const result = createCardSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const card = await createCard(result.data);
    return created(serializeCard(card));
  } catch (error) {
    return handleApiError(error);
  }
}
