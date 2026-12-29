import {
  badRequest,
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { updateGoalSchema } from "@/features/goals/schemas";
import {
  deleteGoal,
  getGoalById,
  updateGoal,
} from "@/features/goals/service";

interface GoalRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: GoalRouteContext) {
  try {
    const { id } = await context.params;
    const goal = await getGoalById(id);
    return ok(goal);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: GoalRouteContext) {
  try {
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = updateGoalSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const goal = await updateGoal(id, result.data);
    return ok(goal);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: GoalRouteContext) {
  try {
    const { id } = await context.params;
    await deleteGoal(id);
    return noContent();
  } catch (error) {
    return handleApiError(error);
  }
}
