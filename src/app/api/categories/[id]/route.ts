import {
  badRequest,
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { updateCategorySchema } from "@/features/categories/schemas";
import {
  deleteCategory,
  getCategoryById,
  updateCategory,
} from "@/features/categories/service";

interface CategoryRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: CategoryRouteContext) {
  try {
    const { id } = await context.params;
    const category = await getCategoryById(id);
    return ok(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: CategoryRouteContext) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = updateCategorySchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const category = await updateCategory(id, result.data);
    return ok(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: CategoryRouteContext) {
  try {
    const { id } = await context.params;
    await deleteCategory(id);
    return noContent();
  } catch (error) {
    return handleApiError(error);
  }
}
