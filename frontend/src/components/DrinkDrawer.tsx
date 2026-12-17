"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import type { Drink, OrderMilk, OrderSize, OrderTemperature } from "@/types";
import { useBag } from "@/lib/bag-context";
import {
  calculateUnitCents,
  cn,
  formatPrice,
  MILK_SURCHARGE_CENTS,
  SIZE_SURCHARGE_CENTS,
} from "@/lib/utils";
import { RatioBlueprint } from "@/components/RatioBlueprint";

interface DrinkDrawerProps {
  drink: Drink | null;
  onClose: () => void;
}

const SIZES: { value: OrderSize; label: string; volumeMl: number; oz: string }[] = [
  { value: "small", label: "Small", volumeMl: 240, oz: "8 oz" },
  { value: "medium", label: "Medium", volumeMl: 355, oz: "12 oz" },
  { value: "large", label: "Large", volumeMl: 470, oz: "16 oz" },
];

const MILKS: { value: OrderMilk; label: string }[] = [
  { value: "whole", label: "Whole" },
  { value: "oat", label: "Oat" },
  { value: "almond", label: "Almond" },
  { value: "none", label: "No Milk" },
];

const FLAVOR_KEYS: { key: "roast" | "sweetness" | "body" | "acidity"; label: string }[] = [
  { key: "roast", label: "Roast" },
  { key: "sweetness", label: "Sweetness" },
  { key: "body", label: "Body" },
  { key: "acidity", label: "Acidity" },
];

export function DrinkDrawer({ drink, onClose }: DrinkDrawerProps) {
  const { addItem, setBagOpen } = useBag();

  const [visualMode, setVisualMode] = useState<"photo" | "ratio">("photo");
  const [size, setSize] = useState<OrderSize>("medium");
  const [temperature, setTemperature] = useState<OrderTemperature>("hot");
  const [milk, setMilk] = useState<OrderMilk>("whole");
  const [espressoShots, setEspressoShots] = useState(2);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!drink) return;
    setVisualMode("photo");
    setSize("medium");
    setTemperature(drink.temperature === "iced" ? "iced" : "hot");
    setMilk(drink.category === "tea" || drink.title.toLowerCase().includes("oat") ? "oat" : "whole");
    setEspressoShots(2);
    setQuantity(1);
    setNotes("");
  }, [drink]);

  useEffect(() => {
    if (!drink) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drink, onClose]);

  const interactiveRecipe = useMemo(() => {
    if (!drink) return [];
    const shotFactor = espressoShots / 2;
    return drink.recipe.map((layer, index) => {
      if (index === 0) {
        return { ...layer, parts: Number((layer.parts * shotFactor).toFixed(2)) };
      }
      return layer;
    });
  }, [drink, espressoShots]);

  if (!drink) return null;

  const sizeInfo = SIZES.find((s) => s.value === size) ?? SIZES[1];
  const unitCents = calculateUnitCents(drink.price_cents, size, milk, espressoShots);
  const totalCents = unitCents * quantity;

  const handleAddToBag = () => {
    addItem({
      drink,
      size,
      temperature,
      milk,
      espresso_shots: espressoShots,
      quantity,
      notes: notes.trim(),
      unit_price_cents: unitCents,
    });
    toast.success(`Added ${quantity} × ${drink.title} to your bag`);
    onClose();
    setBagOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brew-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl bg-[#18120E] text-[#F4ECE2] h-full flex flex-col border-l border-[#30241C] shadow-2xl animate-drawer-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2A1F18] bg-[#140F0C]">
          <span className="text-xs font-medium text-[#C89B5B]">
            {drink.origin} · <span className="capitalize">{drink.category}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close brew sheet"
            className="rounded-lg p-1.5 text-[#9C8B7B] hover:bg-[#241B15] hover:text-[#F4ECE2] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex rounded-lg border border-[#32251D] bg-[#120D0A] p-0.5">
                <button
                  type="button"
                  onClick={() => setVisualMode("photo")}
                  className={cn(
                    "rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    visualMode === "photo"
                      ? "bg-[#C89B5B] text-[#120D0A] font-semibold"
                      : "text-[#A79686] hover:text-[#F4ECE2]"
                  )}
                >
                  Photograph
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode("ratio")}
                  className={cn(
                    "rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    visualMode === "ratio"
                      ? "bg-[#C89B5B] text-[#120D0A] font-semibold"
                      : "text-[#A79686] hover:text-[#F4ECE2]"
                  )}
                >
                  Pour Ratio
                </button>
              </div>
              <span className="font-mono text-xs text-[#9C8B7B]">{sizeInfo.oz}</span>
            </div>

            {visualMode === "photo" ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#2F231B] bg-[#241B15]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={drink.image_url}
                  alt={drink.title}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            ) : (
              <RatioBlueprint
                recipe={interactiveRecipe}
                totalVolumeMl={sizeInfo.volumeMl}
                theme="dark"
              />
            )}
          </div>

          <div className="space-y-2 border-b border-[#2A1F18] pb-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="brew-sheet-title" className="font-serif text-3xl font-medium text-[#F4ECE2]">
                {drink.title}
              </h2>
              <span className="font-mono text-base font-semibold text-[#DFB87C] shrink-0">
                {formatPrice(drink.price_cents)}
              </span>
            </div>
            {drink.tasting_notes && (
              <p className="text-xs font-medium text-[#C89B5B]">{drink.tasting_notes}</p>
            )}
            <p className="text-sm text-[#B5A494] leading-relaxed pt-1">{drink.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-[#2A1F18] pb-5">
            {FLAVOR_KEYS.map(({ key, label }) => {
              const score = drink.flavor_profile?.[key] ?? 3;
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#9C8B7B]">
                    <span>{label}</span>
                    <span className="font-mono text-[#D8C9B8]">{score}/5</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 rounded-full transition-colors",
                          i < score ? "bg-[#C89B5B]" : "bg-[#2C211A]"
                        )}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-5">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-2">
                Cup Size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map((s) => {
                  const active = size === s.value;
                  const extra = SIZE_SURCHARGE_CENTS[s.value];
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setSize(s.value)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-[#C89B5B] bg-[#281E17] text-[#F4ECE2]"
                          : "border-[#2F231B] bg-[#140F0C] text-[#B5A494] hover:border-[#544033]"
                      )}
                    >
                      <span className="block text-xs font-semibold">{s.label}</span>
                      <span
                        className={cn(
                          "block font-mono text-[10px] mt-0.5",
                          active ? "text-[#DFB87C]" : "text-[#7D6D5E]"
                        )}
                      >
                        {s.oz} {extra > 0 ? `+${formatPrice(extra)}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-2">
                  Served
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(["hot", "iced"] as const).map((t) => {
                    const allowed = drink.temperature === "both" || drink.temperature === t;
                    const active = temperature === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={!allowed}
                        onClick={() => setTemperature(t)}
                        className={cn(
                          "rounded-xl border py-2 text-xs font-medium capitalize transition-colors",
                          !allowed
                            ? "border-[#251C16] bg-[#140F0C] text-[#55473C] cursor-not-allowed"
                            : active
                              ? "border-[#C89B5B] bg-[#281E17] text-[#DFB87C] cursor-pointer"
                              : "border-[#2F231B] bg-[#140F0C] text-[#B5A494] hover:border-[#544033] cursor-pointer"
                        )}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-2">
                  Espresso Shots {espressoShots > 2 && `(+$${espressoShots - 2})`}
                </span>
                <div className="flex items-center justify-between rounded-xl border border-[#2F231B] bg-[#140F0C] h-[34px]">
                  <button
                    type="button"
                    disabled={espressoShots <= 1}
                    onClick={() => setEspressoShots((s) => Math.max(1, s - 1))}
                    aria-label="Decrease espresso shots"
                    className="px-3 h-full text-[#F4ECE2] hover:text-[#DFB87C] disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-mono text-xs font-medium text-[#F4ECE2]">
                    {espressoShots} {espressoShots === 1 ? "shot" : "shots"}
                  </span>
                  <button
                    type="button"
                    disabled={espressoShots >= 4}
                    onClick={() => setEspressoShots((s) => Math.min(4, s + 1))}
                    aria-label="Increase espresso shots"
                    className="px-3 h-full text-[#F4ECE2] hover:text-[#DFB87C] disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-2">
                Milk Choice
              </span>
              <div className="grid grid-cols-4 gap-2">
                {MILKS.map((m) => {
                  const active = milk === m.value;
                  const extra = MILK_SURCHARGE_CENTS[m.value];
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setMilk(m.value)}
                      className={cn(
                        "rounded-xl border px-2 py-2 text-center transition-colors cursor-pointer",
                        active
                          ? "border-[#C89B5B] bg-[#281E17] text-[#F4ECE2]"
                          : "border-[#2F231B] bg-[#140F0C] text-[#B5A494] hover:border-[#544033]"
                      )}
                    >
                      <span className="block text-xs font-medium">{m.label}</span>
                      {extra > 0 && (
                        <span
                          className={cn(
                            "block font-mono text-[10px] mt-0.5",
                            active ? "text-[#DFB87C]" : "text-[#7D6D5E]"
                          )}
                        >
                          +{formatPrice(extra)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="brew-notes"
                className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-2"
              >
                Barista Notes (Optional)
              </label>
              <input
                id="brew-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={200}
                placeholder="Half sweet, light ice, ceramic mug..."
                className="w-full rounded-xl border border-[#2F231B] bg-[#140F0C] px-3.5 py-2.5 text-sm text-[#F4ECE2] placeholder:text-[#6D5E51] focus:border-[#C89B5B] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#2A1F18] bg-[#140F0C] px-6 py-4 flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-[#32251D] bg-[#1B1410] h-11">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="px-3 h-full text-[#F4ECE2] hover:text-[#DFB87C] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center font-mono text-xs font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              aria-label="Increase quantity"
              className="px-3 h-full text-[#F4ECE2] hover:text-[#DFB87C] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToBag}
            className="flex-1 h-11 rounded-xl bg-[#C89B5B] text-[#120D0A] px-5 text-sm font-semibold hover:bg-[#DFB87C] transition-colors cursor-pointer flex items-center justify-between"
          >
            <span>Add to Bag</span>
            <span className="font-mono">{formatPrice(totalCents)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
