export async function readApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text();
  let data: unknown = null;

  if (body.trim()) {
    try {
      data = JSON.parse(body);
    } catch {
      throw new Error(`The server returned an invalid response (HTTP ${response.status}). Check the server logs.`);
    }
  }

  if (!response.ok) {
    const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : `The request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }

  if (data === null) {
    throw new Error("The server returned an empty response. Check the server logs and database configuration.");
  }

  return data as T;
}
