interface ApiErrorPayload {
  error?: string;
  details?: Array<{ message?: string }>;
}

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  const hasBody = init?.body !== undefined && init.body !== null;
  const response = await fetch(input, {
    cache: "no-store",
    ...init,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = "Não foi possível concluir a operação. Tente novamente.";
    try {
      const payload = (await response.json()) as ApiErrorPayload;
      if (payload.details && payload.details.length > 0 && payload.details[0]?.message) {
        message = payload.details[0].message;
      } else if (payload.error) {
        message = payload.error;
      }
    } catch {
      // Fallback to default pt-BR error message
    }
    throw new ApiClientError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
