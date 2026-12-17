import { authStorage } from "./authStorage";

const BASE_URL = import.meta.env.VITE_API_URL;

type ApiRequestParams = RequestInit & {
  query?: object;
  responseType?: "json" | "blob" | "text";
  // Prevent infinite refresh
  _retry?: boolean;
  // Skip auth header, used for refresh and login to not pass auth header when it's unneeded.
  _skipAuth?: boolean;
};

async function apiRequest<T>(
  endpoint: string,
  params: ApiRequestParams = {},
): Promise<T> {
  const {
    query,
    responseType = "json",
    _retry,
    _skipAuth,
    ...requestParams
  } = params;

  const url = new URL(`${BASE_URL}${endpoint}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (Array.isArray(value)) {
        value.forEach((v) => url.searchParams.append(key, String(v)));
      } else {
        url.searchParams.append(key, String(value));
      }
    });
  }

  const isFormData = requestParams.body instanceof FormData;
  const token = _skipAuth ? null : authStorage.get();

  console.log("FETCH:", url.toString());

  const response = await fetch(url.toString(), {
    ...requestParams,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(!isFormData && { "Content-Type": "application/json" }),
      ...requestParams.headers,
    },
  });

  // Single retry on refresh
  if (response.status === 401 && !_retry && !_skipAuth) {
    try {
      await authStorage.refresh();
      return apiRequest<T>(endpoint, { ...params, _retry: true });
    } catch {
      authStorage.clear();
      throw new Error("Session expired");
    }
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Error with API: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  switch (responseType) {
    case "blob":
      return (await response.blob()) as T;
    case "text":
      return (await response.text()) as T;
    default:
      return (await response.json()) as T;
  }
}

export default apiRequest;
