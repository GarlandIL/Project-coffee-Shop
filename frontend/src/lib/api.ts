import type {
  AnalyticsData,
  Drink,
  DrinkCategory,
  DrinkCreatePayload,
  DrinkTemperature,
  DrinkUpdatePayload,
  Order,
  OrderCreatePayload,
  OrderPublicTrack,
  OrderStatus,
  TokenResponse,
  UserProfile,
} from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(
  path: string,
  token: string | null = null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const errBody = await response.json();
      if (typeof errBody.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail[0].msg;
      } else if (typeof errBody.message === "string") {
        message = errBody.message;
      }
      code = errBody.code;
    } catch {
      return Promise.reject(new ApiError(message, response.status, code));
    }
    throw new ApiError(message, response.status, code);
  }

  return (await response.json()) as T;
}

export function loginUser(email: string, password: string): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/auth/login", null, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function registerUser(
  full_name: string,
  email: string,
  password: string
): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/auth/register", null, {
    method: "POST",
    body: JSON.stringify({ full_name, email, password }),
  });
}

export function fetchCurrentUser(token: string): Promise<UserProfile> {
  return apiFetch<UserProfile>("/api/auth/me", token);
}

export interface DrinkQueryParams {
  search?: string;
  category?: DrinkCategory | "all";
  temperature?: DrinkTemperature | "all";
}

export function fetchDrinks(
  token: string | null,
  canViewDetail: boolean,
  params: DrinkQueryParams = {}
): Promise<Drink[]> {
  const searchParams = new URLSearchParams();
  if (params.search?.trim()) searchParams.set("search", params.search.trim());
  if (params.category && params.category !== "all") searchParams.set("category", params.category);
  if (params.temperature && params.temperature !== "all") {
    searchParams.set("temperature", params.temperature);
  }
  const query = searchParams.toString();
  const endpoint = canViewDetail && token ? "/api/drinks/detail" : "/api/drinks";
  return apiFetch<Drink[]>(`${endpoint}${query ? `?${query}` : ""}`, token);
}

export function createDrink(token: string, payload: DrinkCreatePayload): Promise<Drink> {
  return apiFetch<Drink>("/api/drinks", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateDrink(
  token: string,
  id: number,
  payload: DrinkUpdatePayload
): Promise<Drink> {
  return apiFetch<Drink>(`/api/drinks/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteDrink(
  token: string,
  id: number
): Promise<{ success: boolean; deleted_id: number }> {
  return apiFetch<{ success: boolean; deleted_id: number }>(`/api/drinks/${id}`, token, {
    method: "DELETE",
  });
}

export function createOrder(
  payload: OrderCreatePayload,
  token: string | null = null
): Promise<OrderPublicTrack> {
  return apiFetch<OrderPublicTrack>("/api/orders", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function trackOrderByCode(orderCode: string): Promise<OrderPublicTrack> {
  return apiFetch<OrderPublicTrack>(`/api/orders/track/${encodeURIComponent(orderCode.trim())}`);
}

export function fetchOrders(token: string, statusFilter?: OrderStatus): Promise<Order[]> {
  const query = statusFilter ? `?status=${statusFilter}` : "";
  return apiFetch<Order[]>(`/api/orders${query}`, token);
}

export function updateOrderStatus(
  token: string,
  orderId: number,
  status: OrderStatus
): Promise<Order> {
  return apiFetch<Order>(`/api/orders/${orderId}/status`, token, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function fetchAnalytics(token: string): Promise<AnalyticsData> {
  return apiFetch<AnalyticsData>("/api/analytics", token);
}
