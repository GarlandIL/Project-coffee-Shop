"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, Flame, Plus, Search, Snowflake } from "lucide-react";
import { toast } from "sonner";
import type { Drink, DrinkCategory, DrinkTemperature } from "@/types";
import { fetchDrinks } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useBag } from "@/lib/bag-context";
import { calculateUnitCents, CATEGORY_LABELS, cn, formatPrice } from "@/lib/utils";
import { DrinkDrawer } from "@/components/DrinkDrawer";

const CATEGORIES: (DrinkCategory | "all")[] = [
  "all",
  "espresso",
  "milk",
  "tea",
  "cold",
  "specialty",
];

function MenuContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessToken, can } = useAuth();
  const { addItem, setBagOpen } = useBag();

  const urlCategory = (searchParams.get("category") as DrinkCategory | null) || "all";
  const urlTemp = (searchParams.get("temp") as DrinkTemperature | null) || "all";
  const urlSearch = searchParams.get("search") || "";

  const [category, setCategory] = useState<DrinkCategory | "all">(urlCategory);
  const [temperature, setTemperature] = useState<DrinkTemperature | "all">(urlTemp);
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [selectedDrink, setSelectedDrink] = useState<Drink | null>(null);

  useEffect(() => {
    setCategory(urlCategory);
    setTemperature(urlTemp);
    setSearchInput(urlSearch);
  }, [urlCategory, urlTemp, urlSearch]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const updateUrlParams = (
    nextCat: DrinkCategory | "all",
    nextTemp: DrinkTemperature | "all",
    nextSearch: string
  ) => {
    const params = new URLSearchParams();
    if (nextCat !== "all") params.set("category", nextCat);
    if (nextTemp !== "all") params.set("temp", nextTemp);
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    const qs = params.toString();
    router.replace(qs ? `/?${qs}#menu` : "/#menu", { scroll: false });
  };

  const canViewDetail = can("get:drinks-detail");

  const { data: drinks, isLoading, isError, refetch } = useQuery({
    queryKey: ["drinks", Boolean(accessToken), canViewDetail, category, temperature, debouncedSearch],
    queryFn: () =>
      fetchDrinks(accessToken, canViewDetail, {
        category,
        temperature,
        search: debouncedSearch,
      }),
  });

  const handleQuickAdd = (e: React.MouseEvent, drink: Drink) => {
    e.stopPropagation();
    const defaultTemp = drink.temperature === "iced" ? "iced" : "hot";
    const defaultMilk = drink.title.toLowerCase().includes("oat") ? "oat" : "whole";
    const unitCents = calculateUnitCents(drink.price_cents, "medium", defaultMilk, 2);
    addItem({
      drink,
      size: "medium",
      temperature: defaultTemp,
      milk: defaultMilk,
      espresso_shots: 2,
      quantity: 1,
      notes: "",
      unit_price_cents: unitCents,
    });
    toast.success(`Added ${drink.title} to your bag`);
    setBagOpen(true);
  };

  return (
    <div>
      <section className="relative min-h-[72vh] flex items-end overflow-hidden border-b border-[#2A1F18]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-pour.jpg"
          alt="Barista hand-pouring velvety steamed milk into handmade stoneware espresso cup"
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02] brightness-[0.62] contrast-[1.1] saturate-[0.9]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#120D0A]/95 via-[#120D0A]/72 to-[#120D0A]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#120D0A] via-transparent to-[#120D0A]/40"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-xl space-y-5">
            <span className="block text-xs font-semibold uppercase tracking-[0.26em] text-[#DFB87C]">
              Reserve Roastery &amp; Tasting Bar
            </span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[60px] font-medium tracking-[-0.02em] leading-[1.04] text-[#F4ECE2]">
              Dark-roasted craft, poured to order.
            </h1>

            <p className="text-base text-[#CBBBA9] leading-relaxed max-w-md">
              Micro-lot espressos, 18-hour cold steeps, and hand-whisked ceremonial matcha, layered
              to exact crema and milk ratios at our walnut bar.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#menu"
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#C89B5B] px-6 py-3.5 text-sm font-semibold text-[#120D0A] hover:bg-[#DFB87C] transition-colors shadow-[0_8px_30px_rgba(200,155,91,0.22)]"
              >
                Explore the Menu
                <ArrowDown className="h-4 w-4" />
              </a>
              <Link
                href="/track"
                className="inline-flex items-center rounded-lg border border-[#F4ECE2]/25 bg-[#1B1410]/65 backdrop-blur-sm px-6 py-3.5 text-sm font-medium text-[#F4ECE2] hover:border-[#C89B5B] hover:bg-[#241B15]/80 transition-colors"
              >
                Track an Order
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 rounded-xl border border-[#F4ECE2]/12 bg-[#16100C]/75 backdrop-blur-md px-6 py-5 max-w-md">
            <div>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#C89B5B]">
                Extraction
              </span>
              <span className="block font-serif text-lg text-[#F4ECE2] mt-1">93°C</span>
              <span className="block text-[11px] text-[#9C8B7B]">9-bar pressure</span>
            </div>
            <div className="border-l border-[#F4ECE2]/10 pl-5">
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#C89B5B]">
                Roast Lots
              </span>
              <span className="block font-serif text-lg text-[#F4ECE2] mt-1">6 Origins</span>
              <span className="block text-[11px] text-[#9C8B7B]">Small-batch</span>
            </div>
            <div className="border-l border-[#F4ECE2]/10 pl-5">
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#C89B5B]">
                Cold Steep
              </span>
              <span className="block font-serif text-lg text-[#F4ECE2] mt-1">18 Hours</span>
              <span className="block text-[11px] text-[#9C8B7B]">Huila, Colombia</span>
            </div>
          </div>
        </div>
      </section>

      <section id="menu" className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 space-y-10">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C89B5B]">
                Seasonal Tasting Menu
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F4ECE2] mt-1.5">
                Handcrafted at the Bar
              </h2>
            </div>
            <p className="text-sm text-[#9C8B7B] max-w-sm">
              Select any beverage to inspect its flavor profile, live layer ratios, and custom shot
              or milk pairings.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-[#2A1F18] bg-[#18120E] p-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(cat);
                      updateUrlParams(cat, temperature, searchInput);
                    }}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-xs font-medium transition-all cursor-pointer",
                      active
                        ? "bg-[#C89B5B] text-[#120D0A] font-semibold shadow-xs"
                        : "text-[#B5A494] hover:text-[#F4ECE2] hover:bg-[#241B15]"
                    )}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-lg border border-[#2F231B] bg-[#120D0A] p-0.5">
                {(["all", "hot", "iced"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTemperature(t);
                      updateUrlParams(category, t, searchInput);
                    }}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                      temperature === t
                        ? "bg-[#2A1F18] text-[#DFB87C]"
                        : "text-[#8E7D6D] hover:text-[#F4ECE2]"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E7D6D]" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search drinks or notes..."
                  aria-label="Filter menu"
                  className="w-full rounded-lg border border-[#2F231B] bg-[#120D0A] pl-9 pr-3 py-2 text-xs text-[#F4ECE2] placeholder:text-[#78685A] focus:border-[#C89B5B] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-[#32251D] bg-[#1B1410] p-12 text-center space-y-3">
            <p className="font-serif text-xl text-[#F4ECE2]">Menu temporarily unavailable</p>
            <p className="text-xs text-[#9C8B7B]">
              Make sure the FastAPI backend is running on port 8000, then retry.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-lg bg-[#C89B5B] px-5 py-2 text-xs font-semibold text-[#120D0A] hover:bg-[#DFB87C] cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#2A1F18] bg-[#1B1410] overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/5] w-full bg-[#241B15]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 rounded bg-[#2B2019]" />
                  <div className="h-5 w-3/4 rounded bg-[#2B2019]" />
                  <div className="h-3 w-full rounded bg-[#241B15]" />
                </div>
              </div>
            ))}
          </div>
        ) : drinks && drinks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#34271E] bg-[#18120E] py-16 text-center space-y-3">
            <p className="font-serif text-xl text-[#F4ECE2]">No drinks match this selection</p>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setTemperature("all");
                setSearchInput("");
                updateUrlParams("all", "all", "");
              }}
              className="rounded-lg border border-[#C89B5B]/60 px-4 py-2 text-xs font-medium text-[#DFB87C] hover:bg-[#C89B5B] hover:text-[#120D0A] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {drinks?.map((drink) => (
              <article
                key={drink.id}
                onClick={() => setSelectedDrink(drink)}
                className="group rounded-2xl border border-[#2C211A] bg-[#1B1410] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:border-[#C89B5B]/55 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(0,0,0,0.45)] cursor-pointer"
              >
                <div>
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#241B15]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={drink.image_url}
                      alt={drink.title}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 brightness-[0.94] contrast-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1B1410] via-[#1B1410]/45 to-transparent"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, drink)}
                      aria-label={`Quick add ${drink.title} to bag`}
                      className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#C89B5B] text-[#120D0A] shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hover:bg-[#DFB87C] cursor-pointer"
                    >
                      <Plus className="h-4 w-4 stroke-[2.4]" />
                    </button>
                  </div>

                  <div className="px-5 pt-2 pb-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#9C8B7B]">
                      <span className="truncate">{drink.origin}</span>
                      <span className="inline-flex items-center gap-1 capitalize shrink-0 text-[#B5A494]">
                        {drink.temperature === "iced" ? (
                          <Snowflake className="h-3 w-3 text-sky-300/80" />
                        ) : (
                          <Flame className="h-3 w-3 text-[#C89B5B]" />
                        )}
                        {drink.temperature}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-xl font-medium text-[#F4ECE2] group-hover:text-[#DFB87C] transition-colors leading-snug">
                        {drink.title}
                      </h3>
                      <span className="font-mono text-sm font-semibold text-[#DFB87C] shrink-0">
                        {formatPrice(drink.price_cents)}
                      </span>
                    </div>

                    <p className="text-xs text-[#9C8B7B] line-clamp-2 leading-relaxed">
                      {drink.tasting_notes || drink.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[#281E17] flex items-center justify-between text-xs font-medium text-[#B5A494] group-hover:text-[#DFB87C] transition-colors">
                  <span>Customize Pour</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <DrinkDrawer drink={selectedDrink} onClose={() => setSelectedDrink(null)} />
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 text-sm text-[#9C8B7B]">
          Loading menu...
        </div>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
