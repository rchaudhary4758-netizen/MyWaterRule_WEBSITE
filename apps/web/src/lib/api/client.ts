import type { ApiResponse } from '@my-water-rule/shared';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1'
).replace(/\/+$/, '');

export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 0, code = 'networkError', details?: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface ApiFetchOptions extends RequestInit {
  query?: Record<string, string | number | boolean | undefined>;
}

function buildUrl(path: string, query?: ApiFetchOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && String(value).trim() !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiRequest<TData>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<TData> {
  const { query, headers, ...fetchInit } = options;

  const mergedHeaders = new Headers(headers);
  if (fetchInit.body !== undefined && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...fetchInit,
      headers: mergedHeaders,
      credentials: 'include',
    });
  } catch {
    throw new ApiRequestError(
      'Unable to reach the server. Please verify the API service is running.',
      0,
      'networkError',
    );
  }

  let payload: ApiResponse<TData> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<TData>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || !payload.success) {
    const errorMessage =
      payload && !payload.success
        ? payload.error.message
        : `Request failed with status ${response.status}`;
    const errorCode = payload && !payload.success ? (payload.error.code ?? 'apiError') : 'apiError';
    const errorDetails = payload && !payload.success ? payload.error.details : undefined;

    throw new ApiRequestError(errorMessage, response.status, errorCode, errorDetails);
  }

  return payload.data;
}
