export async function dataRequest<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as { data?: T; error?: string };
  if (!response.ok) throw new Error(result.error || "Database request failed.");
  return result.data as T;
}
