/** Browser-only: calls the API and returns the fresh data, or throws a message fit to show. */
export class SendError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function send<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  options: { body?: unknown; deviceId?: string } = {},
): Promise<T> {
  const fallback = "Something went wrong. Check your connection and try again.";
  let res: Response;
  let data: unknown;
  try {
    res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(options.deviceId ? { "x-device-id": options.deviceId } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    data = await res.json();
  } catch {
    throw new SendError(fallback, 0);
  }
  if (!res.ok) throw new SendError((data as { error?: string } | null)?.error ?? fallback, res.status);
  return data as T;
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Try again.");
