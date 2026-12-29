import {
  badRequest,
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { updateTaskSchema } from "@/features/tasks/schemas";
import { deleteTask, updateTask } from "@/features/tasks/service";

interface TaskRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: TaskRouteContext) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = updateTaskSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const task = await updateTask(id, result.data);
    return ok(task);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: TaskRouteContext) {
  try {
    const { id } = await context.params;
    await deleteTask(id);
    return noContent();
  } catch (error) {
    return handleApiError(error);
  }
}
