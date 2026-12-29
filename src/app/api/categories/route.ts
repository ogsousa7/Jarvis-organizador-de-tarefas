import { connection } from "next/server";
import {
  badRequest,
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { createCategorySchema } from "@/features/categories/schemas";
import { createCategory, listCategories } from "@/features/categories/service";

export async function GET() {
  await connection();
  try {
    const categories = await listCategories();
    return ok(categories);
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

    const result = createCategorySchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const category = await createCategory(result.data);
    return created(category);
  } catch (error) {
    return handleApiError(error);
  }
}
