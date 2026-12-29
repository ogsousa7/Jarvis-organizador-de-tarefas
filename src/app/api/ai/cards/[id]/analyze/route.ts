import { handleApiError, ok } from "@/lib/api-response";
import { analyzeCardWithAi } from "@/features/ai/service";

interface AnalyzeCardRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  _request: Request,
  context: AnalyzeCardRouteContext,
) {
  try {
    const { id } = await context.params;
    const analysis = await analyzeCardWithAi(id);
    return ok(analysis);
  } catch (error) {
    return handleApiError(error);
  }
}
