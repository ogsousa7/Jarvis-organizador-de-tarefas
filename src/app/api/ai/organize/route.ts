import {
  badRequest,
  created,
  handleApiError,
  parseJsonBody,
} from "@/lib/api-response";
import { organizeIdeaInputSchema } from "@/features/ai/schemas";
import { organizeIdea } from "@/features/ai/service";

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = organizeIdeaInputSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const organized = await organizeIdea(result.data);
    return created(organized);
  } catch (error) {
    return handleApiError(error);
  }
}
