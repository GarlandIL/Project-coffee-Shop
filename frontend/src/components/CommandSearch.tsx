"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { fetchDrinks } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatPrice } from "@/lib/utils";
import type { Drink } from "@/types";

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
  onSelectDrink?: (drink: Drink) => void;
}

export function CommandSearch({ open, onClose, onSelectDrink }: CommandSearchProps) {
  const router = useRouter();
  const { accessToken, can } = useAuth();
  const [query, setQuery] = useState("");

  const { data: drinks } = useQuery({
    queryKey: ["drinks-search", Boolean(accessToken), query],
    queryFn: () => fetchDrinks(accessToken, can("get:drinks-detail"), { search: query }),
    enabled: open,
  });

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSelect = (drink: Drink) => {
    onClose();
    if (onSelectDrink) {
      onSelectDrink(drink);
    } else {
      router.push(`/?search=${encodeURIComponent(drink.title)}#menu`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-xs pt-[12vh] px-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Search menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#1B1410] border border-[#34271E] shadow-2xl animate-modal-in overflow-hidden text-[#F4ECE2]">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#2A1F18]">
          <Search className="h-4 w-4 text-[#C89B5B]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search drinks, origins (Ethiopia, Kyoto), or notes..."
            className="flex-1 bg-transparent text-sm text-[#F4ECE2] placeholder:text-[#7D6D5E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#9C8B7B] hover:text-[#F4ECE2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#261C16]">
          {!drinks || drinks.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#9C8B7B]">No matching beverages found.</p>
          ) : (
            drinks.map((drink) => (
              <button
                key={drink.id}
                type="button"
                onClick={() => handleSelect(drink)}
                className="w-full flex items-center gap-3.5 px-4 py-3 text-left hover:bg-[#241B15] transition-colors cursor-pointer"
              >
                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md border border-[#32251D] bg-[#241B15]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={drink.image_url}
                    alt={drink.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-sm font-medium text-[#F4ECE2] truncate">
                    {drink.title}
                  </p>
                  <p className="text-[11px] text-[#9C8B7B] truncate">
                    {drink.origin} · {drink.tasting_notes}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#DFB87C]">
                  {formatPrice(drink.price_cents)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
