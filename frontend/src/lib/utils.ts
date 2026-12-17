import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DrinkCategory, OrderMilk, OrderSize, OrderStatus } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatElapsedTimer(isoDate: string, nowMs: number): string {
  const created = new Date(isoDate).getTime();
  const totalSec = Math.max(0, Math.floor((nowMs - created) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, "0")}m`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const SIZE_SURCHARGE_CENTS: Record<OrderSize, number> = {
  small: 0,
  medium: 75,
  large: 150,
};

export const MILK_SURCHARGE_CENTS: Record<OrderMilk, number> = {
  whole: 0,
  none: 0,
  oat: 80,
  almond: 80,
};

export const EXTRA_SHOT_CENTS = 100;

export function calculateUnitCents(
  baseCents: number,
  size: OrderSize,
  milk: OrderMilk,
  espressoShots: number
): number {
  const extraShots = Math.max(0, espressoShots - 2);
  return (
    baseCents +
    SIZE_SURCHARGE_CENTS[size] +
    MILK_SURCHARGE_CENTS[milk] +
    extraShots * EXTRA_SHOT_CENTS
  );
}

export const CATEGORY_LABELS: Record<DrinkCategory | "all", string> = {
  all: "All",
  espresso: "Espresso",
  milk: "Milk & Lattes",
  tea: "Tea & Matcha",
  cold: "Cold Brew",
  specialty: "Seasonal & Specialty",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Received",
  preparing: "Crafting at Bar",
  ready: "Ready for Pickup",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const STUDIO_IMAGE_PRESETS = [
  { label: "Velvet Cortado", url: "/images/cortado.jpg" },
  { label: "Matcha Oat Cloud", url: "/images/matcha.jpg" },
  { label: "Caramel Cold Brew", url: "/images/coldbrew.jpg" },
  { label: "Honey Flat White", url: "/images/flatwhite.jpg" },
  { label: "Shaken Espresso", url: "/images/shaken-espresso.jpg" },
  { label: "Cardamom Chai", url: "/images/chai.jpg" },
  { label: "Midnight Mocha", url: "/images/mocha.jpg" },
  { label: "Yuzu Tonic", url: "/images/yuzu-tonic.jpg" },
];

export const INGREDIENT_COLOR_SWATCHES = [
  { label: "Dark Espresso", hex: "#3D231A" },
  { label: "Ristretto", hex: "#54331E" },
  { label: "Burnt Caramel", hex: "#B86B21" },
  { label: "Honey", hex: "#D49324" },
  { label: "Spiced Chai", hex: "#94522A" },
  { label: "Uji Matcha", hex: "#5F8A47" },
  { label: "Steamed Milk", hex: "#EFE2CE" },
  { label: "Oat Cream", hex: "#F0E4D4" },
  { label: "Microfoam", hex: "#FBF7F0" },
  { label: "Yuzu Citrus", hex: "#E6BC45" },
  { label: "Tonic Water", hex: "#DFEEF5" },
  { label: "Dark Cacao", hex: "#331D18" },
];
