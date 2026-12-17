export type DrinkCategory = "espresso" | "milk" | "tea" | "cold" | "specialty";
export type DrinkTemperature = "hot" | "iced" | "both";
export type OrderSize = "small" | "medium" | "large";
export type OrderTemperature = "hot" | "iced";
export type OrderMilk = "whole" | "oat" | "almond" | "none";
export type OrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";
export type UserRole = "customer" | "barista" | "manager";

export type Permission =
  | "get:drinks-detail"
  | "post:drinks"
  | "patch:drinks"
  | "delete:drinks"
  | "get:orders"
  | "patch:orders"
  | "get:analytics";

export interface FlavorProfile {
  roast: number;
  sweetness: number;
  body: number;
  acidity: number;
}

export interface ShortIngredient {
  color: string;
  parts: number;
  name?: string;
}

export interface Ingredient {
  name: string;
  color: string;
  parts: number;
}

export interface Drink {
  id: number;
  title: string;
  description: string;
  tasting_notes: string;
  origin: string;
  image_url: string;
  category: DrinkCategory;
  temperature: DrinkTemperature;
  price_cents: number;
  recipe: ShortIngredient[];
  flavor_profile: FlavorProfile;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface DrinkCreatePayload {
  title: string;
  description: string;
  tasting_notes: string;
  origin: string;
  image_url: string;
  category: DrinkCategory;
  temperature: DrinkTemperature;
  price_cents: number;
  recipe: Ingredient[];
  flavor_profile: FlavorProfile;
  is_featured: boolean;
}

export type DrinkUpdatePayload = Partial<DrinkCreatePayload>;

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  drink_id: number | null;
  drink_title: string;
  size: OrderSize;
  temperature: OrderTemperature;
  milk: OrderMilk;
  espresso_shots: number;
  quantity: number;
  custom_recipe: Ingredient[];
  notes: string;
  total_cents: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface OrderPublicTrack {
  id: number;
  order_code: string;
  customer_name: string;
  drink_title: string;
  size: OrderSize;
  temperature: OrderTemperature;
  milk: OrderMilk;
  espresso_shots: number;
  quantity: number;
  notes: string;
  total_cents: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface OrderCreatePayload {
  customer_name: string;
  drink_id: number;
  size: OrderSize;
  temperature: OrderTemperature;
  milk: OrderMilk;
  espresso_shots: number;
  quantity: number;
  notes: string;
}

export interface BagItem {
  uid: string;
  drink: Drink;
  size: OrderSize;
  temperature: OrderTemperature;
  milk: OrderMilk;
  espresso_shots: number;
  quantity: number;
  notes: string;
  unit_price_cents: number;
}

export interface TopDrinkMetric {
  drink_title: string;
  order_count: number;
  revenue_cents: number;
}

export interface AnalyticsData {
  total_drinks: number;
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  total_revenue_cents: number;
  average_order_cents: number;
  status_breakdown: Record<OrderStatus, number>;
  top_drinks: TopDrinkMetric[];
}

export interface UserProfile {
  id: number | null;
  email: string;
  full_name: string;
  role: UserRole;
  permissions: Permission[];
  auth_provider: "local_jwt" | "auth0";
}

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
  user: UserProfile;
}
