export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export async function parseErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) {
      return body.message.join(", ") || fallbackMessage;
    }
    if (typeof body.message === "string" && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Ignore non-JSON error body
  }
  return fallbackMessage;
}

export async function requestJson<T>(
  baseUrl: string,
  path: string,
  options: RequestInit & { fallbackError?: string } = {},
): Promise<T> {
  const {
    fallbackError = "Terjadi kesalahan saat menghubungi server",
    ...init
  } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${baseUrl}${normalizedPath}`, init);

  if (!response.ok) {
    const message = await parseErrorMessage(response, fallbackError);
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}
