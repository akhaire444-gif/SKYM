import type { paths } from "./schema";

export type { paths };
export type ApiPaths = paths;

type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export class ApiClientError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
  cookieHeader?: string;
  fetchImpl?: typeof fetch;
}

type PathMethod<P extends keyof paths, M extends HttpMethod> = paths[P] extends {
  [K in M]: infer Op;
}
  ? Op
  : never;

type QueryParams<Op> = Op extends { parameters: { query?: infer Q } } ? Q : never;
type PathParams<Op> = Op extends { parameters: { path: infer P } } ? P : never;
type RequestBody<Op> = Op extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? B
  : Op extends {
        requestBody?: { content: { "application/json": infer B } };
      }
    ? B
    : unknown;

type JsonResponse200<Op> = Op extends {
  responses: { 200: { content: { "application/json": infer R } } };
}
  ? R
  : Op extends {
        responses: { 201: { content: { "application/json": infer R } } };
      }
    ? R
    : unknown;

function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function interpolatePath(template: string, pathParams?: Record<string, string | number>): string {
  if (!pathParams) return template;
  return template.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const val = pathParams[key];
    return encodeURIComponent(String(val ?? ""));
  });
}

function appendQuery(url: string, query?: Record<string, unknown>): string {
  if (!query) return url;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${url}?${qs}` : url;
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? "";
  const fetchFn = options.fetchImpl ?? fetch;

  async function ensureBrowserCsrfToken(): Promise<string | null> {
    if (typeof document === "undefined") return null;
    const existing = readBrowserCookie("skym_csrf");
    if (existing) return existing;
    const res = await fetchFn(`${baseUrl}/api/v1/public/csrf`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return readBrowserCookie("skym_csrf");
    const data = (await res.json().catch(() => null)) as { csrfToken?: string } | null;
    return data?.csrfToken ?? readBrowserCookie("skym_csrf");
  }

  async function request<P extends keyof paths, M extends HttpMethod>(
    method: M,
    path: P,
    init?: {
      params?: PathParams<PathMethod<P, M>>;
      query?: QueryParams<PathMethod<P, M>>;
      body?: RequestBody<PathMethod<P, M>> | FormData;
      headers?: Record<string, string>;
      cache?: RequestCache;
    }
  ): Promise<JsonResponse200<PathMethod<P, M>>> {
    const upperMethod = method.toUpperCase();
    const resolvedPath = interpolatePath(
      String(path),
      init?.params as Record<string, string | number> | undefined
    );
    const url = appendQuery(
      `${baseUrl}${resolvedPath}`,
      init?.query as Record<string, unknown> | undefined
    );

    const headers: Record<string, string> = {
      ...(init?.headers ?? {}),
    };

    if (options.cookieHeader) {
      headers.cookie = options.cookieHeader;
    }

    const isMutating = upperMethod !== "GET" && upperMethod !== "HEAD";
    if (isMutating && !headers["x-csrf-token"]) {
      const csrf = await ensureBrowserCsrfToken();
      if (csrf) {
        headers["x-csrf-token"] = csrf;
      }
    }

    let bodyPayload: BodyInit | undefined;
    if (init?.body instanceof FormData) {
      bodyPayload = init.body;
    } else if (init?.body !== undefined) {
      headers["Content-Type"] = "application/json";
      bodyPayload = JSON.stringify(init.body);
    }

    const res = await fetchFn(url, {
      method: upperMethod,
      headers,
      body: bodyPayload,
      credentials: "same-origin",
      cache: init?.cache ?? "no-store",
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string; fieldErrors?: Record<string, string[]> };
      } | null;
      throw new ApiClientError(
        res.status,
        errJson?.error?.code || "HTTP_ERROR",
        errJson?.error?.message || `Request failed (${res.status})`,
        errJson?.error?.fieldErrors
      );
    }

    if (res.status === 204) {
      return undefined as JsonResponse200<PathMethod<P, M>>;
    }

    return (await res.json()) as JsonResponse200<PathMethod<P, M>>;
  }

  return {
    get: <P extends keyof paths>(
      path: P,
      init?: Parameters<typeof request<P, "get">>[2]
    ) => request("get", path, init),
    post: <P extends keyof paths>(
      path: P,
      init?: Parameters<typeof request<P, "post">>[2]
    ) => request("post", path, init),
    put: <P extends keyof paths>(
      path: P,
      init?: Parameters<typeof request<P, "put">>[2]
    ) => request("put", path, init),
    patch: <P extends keyof paths>(
      path: P,
      init?: Parameters<typeof request<P, "patch">>[2]
    ) => request("patch", path, init),
    delete: <P extends keyof paths>(
      path: P,
      init?: Parameters<typeof request<P, "delete">>[2]
    ) => request("delete", path, init),
  };
}
