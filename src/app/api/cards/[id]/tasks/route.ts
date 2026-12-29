import {
  badRequest,
  created,
  handleApiError,
  parseJsonBody,
} from "@/lib/api-response";
import { createTaskSchema } from "@/features/tasks/schemas";
import { createTask } from "@/features/tasks/service";

interface CardTasksRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: CardTasksRouteContext) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = createTaskSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const task = await createTask(id, result.data);
    return created(task);
  } catch (error) {
    return handleApiError(error);
  }
}
