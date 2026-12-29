import { connection, type NextRequest } from "next/server";
import { badRequest, handleApiError } from "@/lib/api-response";
import {
  buildCardsCsvExport,
  buildJsonExport,
} from "@/features/export/service";
import { toBrazilDayKey } from "@/features/focus/stats";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const rawFormat = request.nextUrl.searchParams.get("format");
    const format = (rawFormat ?? "json").trim().toLowerCase();

    if (format !== "json" && format !== "csv") {
      return badRequest(
        undefined,
        "Formato de exportação inválido. Use json ou csv",
      );
    }

    const dateStamp = toBrazilDayKey(new Date());

    if (format === "csv") {
      const csv = await buildCardsCsvExport();
      return new Response(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="jarvis-dados-${dateStamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const payload = await buildJsonExport();
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="jarvis-dados-${dateStamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
