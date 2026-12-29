import {
  badRequest,
  created,
  handleApiError,
  parseJsonBody,
} from "@/lib/api-response";
import { brainDumpInputSchema } from "@/features/ai/schemas";
import { processBrainDump } from "@/features/ai/service";

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const result = brainDumpInputSchema.safeParse(parsedBody.data);
    if (!result.success) {
      return badRequest(result.error.issues);
    }

    const processed = await processBrainDump(result.data);
    return created(processed);
  } catch (error) {
    return handleApiError(error);
  }
}
