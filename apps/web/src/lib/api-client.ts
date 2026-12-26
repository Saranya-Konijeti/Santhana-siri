const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
let accessToken: string | null = null;
let csrfToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (typeof document === "undefined") return null;

  const cookie = document.cookie
    .split("; ")
    .find((value) => value.startsWith("csrfToken="));
  csrfToken = cookie ? decodeURIComponent(cookie.slice("csrfToken=".length)) : null;
  return csrfToken;
}

export async function silentRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const token = getCsrfToken();
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-csrf-token": token } : {}),
        },
        credentials: "include",
        body: "{}",
      });
      if (!response.ok) return false;
      const data = (await response.json()) as {
        accessToken: string;
        csrfToken: string;
        forcePasswordChange: boolean;
      };
      accessToken = data.accessToken;
      csrfToken = data.csrfToken;
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });
  const data = (await response.json()) as {
    accessToken?: string;
    csrfToken?: string;
    forcePasswordChange?: boolean;
    message?: string;
  };
  if (!response.ok) throw new Error(data.message ?? "Login failed");
  if (!data.accessToken) throw new Error("Login response did not contain an access token");
  accessToken = data.accessToken;
  csrfToken = data.csrfToken ?? null;
  return data;
}

export async function logout() {
  try {
    await apiRequest<{ loggedOut: boolean }>("/auth/logout", { method: "POST" });
  } finally {
    accessToken = null;
    csrfToken = null;
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const request = async () => {
    const headers = new Headers(init.headers);
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    if (["POST", "PUT", "PATCH", "DELETE"].includes((init.method ?? "GET").toUpperCase())) {
      const token = getCsrfToken();
      if (token) headers.set("x-csrf-token", token);
    }

    return fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers,
    });
  };

  let response = await request();
  if (response.status === 401 && (await silentRefresh())) {
    response = await request();
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => ({ message: "Request failed" }))) as { message?: string };
    throw new Error(data.message ?? "Request failed");
  }
  return (await response.json()) as T;
}

export async function apiDownload(path: string): Promise<{
  blob: Blob;
  filename: string | null;
}> {
  const request = () =>
    fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });

  let response = await request();
  if (response.status === 401 && (await silentRefresh())) {
    response = await request();
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => ({ message: "Download failed" }))) as { message?: string };
    throw new Error(data.message ?? "Download failed");
  }
  const contentDisposition = response.headers.get("content-disposition");
  const filename = contentDisposition?.match(/filename="([^"]+)"/i)?.[1] ?? null;
  return { blob: await response.blob(), filename };
}
