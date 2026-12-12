import { createApiClient } from "@skym/api-client";

export function getApiInternalUrl(): string {
  return process.env.API_INTERNAL_URL || "http://127.0.0.1:4000";
}

export async function getServerApi() {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  return createApiClient({
    baseUrl: getApiInternalUrl(),
    cookieHeader: cookieHeader || undefined,
  });
}

export const browserApi = createApiClient({ baseUrl: "" });
