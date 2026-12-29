import { connection } from "next/server";
import {
  badRequest,
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { createGoalSchema } from "@/features/goals/schemas";
import { createGoal, listGoals } from "@/features/goals/service";

export async function GET() {
  await connection();
  try {
    const goals = await listGoals();
    return ok(goals);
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

    const result = createGoalSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const goal = await createGoal(result.data);
    return created(goal);
  } catch (error) {
    return handleApiError(error);
  }
}
