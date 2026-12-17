"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useBag } from "@/lib/bag-context";
import { useAuth } from "@/lib/auth-context";
import { createOrder } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

export function BagDrawer() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, accessToken } = useAuth();
  const {
    items,
    subtotalCents,
    bagOpen,
    setBagOpen,
    updateQuantity,
    removeItem,
    clearBag,
    rememberOrderCode,
  } = useBag();

  const [customerName, setCustomerName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.full_name && !customerName) {
      setCustomerName(user.full_name);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (!bagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBagOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bagOpen, setBagOpen]);

  if (!bagOpen) return null;

  const taxCents = Math.round(subtotalCents * 0.0825);
  const grandTotalCents = subtotalCents + taxCents;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customerName.trim();
    if (!trimmed) {
      toast.error("Please enter a name for pickup.");
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const createdOrders = [];
      for (const item of items) {
        const created = await createOrder(
          {
            customer_name: trimmed,
            drink_id: item.drink.id,
            size: item.size,
            temperature: item.temperature,
            milk: item.milk,
            espresso_shots: item.espresso_shots,
            quantity: item.quantity,
            notes: item.notes,
          },
          accessToken
        );
        createdOrders.push(created);
        rememberOrderCode(created.order_code);
      }

      clearBag();
      setBagOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });

      const firstCode = createdOrders[0]?.order_code;
      toast.success(
        createdOrders.length === 1
          ? `Order ${firstCode} sent to the bar`
          : `${createdOrders.length} drinks sent to the bar`
      );
      if (firstCode) {
        router.push(`/track?code=${encodeURIComponent(firstCode)}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete checkout");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setBagOpen(false);
      }}
    >
      <div className="w-full max-w-md bg-[#18120E] text-[#F4ECE2] h-full flex flex-col border-l border-[#30241C] shadow-2xl animate-drawer-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2A1F18] bg-[#140F0C]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#C89B5B]" />
            <h2 id="bag-drawer-title" className="font-serif text-lg font-medium">
              Your Order Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label="Close bag"
            className="rounded-lg p-1.5 text-[#9C8B7B] hover:bg-[#241B15] hover:text-[#F4ECE2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-3">
              <p className="font-serif text-2xl text-[#F4ECE2]">Your bag is empty</p>
              <p className="text-xs text-[#9C8B7B] max-w-xs leading-relaxed">
                Select any beverage from our Reserve menu to customize size, milk, and espresso
                shots.
              </p>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="mt-2 rounded-lg bg-[#C89B5B] px-5 py-2.5 text-xs font-semibold text-[#120D0A] hover:bg-[#DFB87C] transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#2A1F18]">
              {items.map((item) => (
                <li key={item.uid} className="py-4 flex gap-4">
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#2F231B] bg-[#241B15]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.drink.image_url}
                      alt={item.drink.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-base font-medium text-[#F4ECE2] truncate">
                        {item.drink.title}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-[#DFB87C]">
                        {formatPrice(item.unit_price_cents * item.quantity)}
                      </span>
                    </div>
                    <p className="text-[11px] capitalize text-[#9C8B7B] mt-1">
                      {item.size} · {item.temperature} · {item.milk} milk · {item.espresso_shots}{" "}
                      shots
                    </p>
                    {item.notes && (
                      <p className="text-xs text-[#C89B5B] mt-1 italic">&ldquo;{item.notes}&rdquo;</p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-[#32251D] bg-[#140F0C]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.uid, -1)}
                          aria-label="Decrease quantity"
                          className="px-2.5 py-1 text-[#F4ECE2] hover:text-[#DFB87C] cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2 font-mono text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.uid, 1)}
                          aria-label="Increase quantity"
                          className="px-2.5 py-1 text-[#F4ECE2] hover:text-[#DFB87C] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.uid)}
                        aria-label={`Remove ${item.drink.title}`}
                        className="text-[#8E7D6D] hover:text-rose-400 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-[#2A1F18] bg-[#140F0C] px-6 py-5 space-y-4"
          >
            <div>
              <label
                htmlFor="bag-customer-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-1.5"
              >
                Pickup Name
              </label>
              <input
                id="bag-customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Name for the cup"
                className="w-full rounded-xl border border-[#2F231B] bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#F4ECE2] placeholder:text-[#6D5E51] focus:border-[#C89B5B] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 text-xs border-t border-[#2A1F18] pt-3 font-mono">
              <div className="flex justify-between text-[#9C8B7B]">
                <span>Subtotal</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-[#9C8B7B]">
                <span>Est. Tax</span>
                <span>{formatPrice(taxCents)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#F4ECE2] pt-1.5 border-t border-[#2A1F18]">
                <span>Total</span>
                <span className="text-[#DFB87C]">{formatPrice(grandTotalCents)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#C89B5B] text-[#120D0A] px-5 text-sm font-semibold hover:bg-[#DFB87C] disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{submitting ? "Sending to Bar..." : "Submit Order"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
