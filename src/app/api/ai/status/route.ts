import { connection } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { getAiStatus } from "@/features/ai/service";

export async function GET() {
  await connection();

  try {
    const status = getAiStatus();
    return ok(status);
  } catch (error) {
    return handleApiError(error);
  }
}
