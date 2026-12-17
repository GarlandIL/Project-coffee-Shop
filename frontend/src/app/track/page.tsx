"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Clock, RefreshCw } from "lucide-react";
import { trackOrderByCode } from "@/lib/api";
import { useBag } from "@/lib/bag-context";
import { cn, formatPrice, STATUS_LABELS } from "@/lib/utils";
import type { OrderStatus } from "@/types";

const STEPS: { key: OrderStatus; label: string; detail: string }[] = [
  { key: "pending", label: "Received", detail: "Queued at the espresso bar" },
  { key: "preparing", label: "Crafting", detail: "Dialing shots & steaming milk" },
  { key: "ready", label: "Ready", detail: "Waiting at pickup counter" },
  { key: "completed", label: "Picked Up", detail: "Enjoy your pour" },
];

const STEP_INDEX: Record<OrderStatus, number> = {
  pending: 0,
  preparing: 1,
  ready: 2,
  completed: 3,
  cancelled: -1,
};

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const { recentOrderCodes } = useBag();
  const initialCode = searchParams.get("code") || recentOrderCodes[0] || "RC-1041";

  const [inputCode, setInputCode] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);

  useEffect(() => {
    const paramCode = searchParams.get("code");
    if (paramCode) {
      setInputCode(paramCode);
      setActiveCode(paramCode);
    }
  }, [searchParams]);

  const { data: order, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["track-order", activeCode],
    queryFn: () => trackOrderByCode(activeCode),
    enabled: Boolean(activeCode.trim()),
    refetchInterval: 8_000,
    retry: false,
  });

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    setActiveCode(inputCode.trim().toUpperCase());
  };

  const currentStep = order ? STEP_INDEX[order.status] : -1;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14 space-y-10">
      <div className="space-y-2 border-b border-[#2A1F18] pb-6">
        <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C89B5B]">
          Live Bar Progress
        </span>
        <h1 className="font-serif text-4xl font-medium text-[#F4ECE2]">Track Your Order</h1>
        <p className="text-sm text-[#9C8B7B]">
          Enter your ticket code to follow your drink in real time as it moves through the espresso
          bar.
        </p>
      </div>

      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          placeholder="e.g. RC-1041"
          aria-label="Order ticket code"
          className="flex-1 rounded-xl border border-[#32251D] bg-[#1B1410] px-4 py-3 font-mono text-sm uppercase tracking-wider text-[#F4ECE2] placeholder:text-[#78685A] focus:border-[#C89B5B] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C89B5B] px-6 py-3 text-sm font-semibold text-[#120D0A] hover:bg-[#DFB87C] transition-colors cursor-pointer"
        >
          Lookup Ticket
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#8E7D6D]">Recent / Sample:</span>
        {Array.from(new Set([...recentOrderCodes, "RC-1041", "RC-1040", "RC-1039"])).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setInputCode(code);
              setActiveCode(code);
            }}
            className={cn(
              "rounded-lg border px-3 py-1 font-mono text-xs transition-colors cursor-pointer",
              activeCode === code
                ? "border-[#C89B5B] bg-[#C89B5B] text-[#120D0A] font-semibold"
                : "border-[#32251D] bg-[#1B1410] text-[#B5A494] hover:border-[#C89B5B]/60"
            )}
          >
            {code}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-[#2A1F18] bg-[#1B1410] p-10 animate-pulse space-y-4">
          <div className="h-4 w-32 rounded bg-[#2A1F18]" />
          <div className="h-8 w-2/3 rounded bg-[#2A1F18]" />
          <div className="h-24 w-full rounded bg-[#241B15]" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-[#2A1F18] bg-[#1B1410] p-10 text-center space-y-2">
          <p className="font-serif text-xl text-[#F4ECE2]">Ticket not found</p>
          <p className="text-xs text-[#9C8B7B]">
            {(error as Error)?.message || `No order found for code "${activeCode}".`}
          </p>
        </div>
      ) : order ? (
        <div className="rounded-2xl border border-[#32251D] bg-[#1B1410] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 border-b border-[#2A1F18] bg-[#16100C]">
            <div>
              <span className="font-mono text-xs font-semibold text-[#DFB87C]">
                Ticket {order.order_code}
              </span>
              <h2 className="font-serif text-2xl font-medium text-[#F4ECE2] mt-0.5">
                {order.quantity} × {order.drink_title}
              </h2>
              <p className="text-xs text-[#9C8B7B] mt-1">
                Prepared for <strong className="text-[#F4ECE2]">{order.customer_name}</strong> ·{" "}
                <span className="capitalize">
                  {order.size} · {order.temperature} · {order.milk} milk · {order.espresso_shots}{" "}
                  shots
                </span>
              </p>
            </div>
            <div className="text-right space-y-1">
              <span className="block font-mono text-lg font-semibold text-[#DFB87C]">
                {formatPrice(order.total_cents)}
              </span>
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex items-center gap-1 text-[11px] text-[#9C8B7B] hover:text-[#F4ECE2] cursor-pointer"
              >
                <RefreshCw className={cn("h-3 w-3", isFetching && "animate-spin")} />
                Auto-updating
              </button>
            </div>
          </div>

          {order.status === "cancelled" ? (
            <div className="p-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
                Order Cancelled
              </p>
              <p className="text-sm text-[#9C8B7B] mt-1">
                This ticket was cancelled at the bar. Please place a new order if needed.
              </p>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D8C9B8]">
                <Clock className="h-4 w-4 text-[#C89B5B]" />
                Current Status: <strong className="text-[#DFB87C]">{STATUS_LABELS[order.status]}</strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                {STEPS.map((step, idx) => {
                  const done = idx < currentStep;
                  const active = idx === currentStep;
                  return (
                    <div
                      key={step.key}
                      className={cn(
                        "rounded-xl border p-4 transition-colors",
                        active
                          ? "border-[#C89B5B] bg-[#281E17] text-[#F4ECE2]"
                          : done
                            ? "border-[#3B2E24] bg-[#201813] text-[#D8C9B8]"
                            : "border-[#261C16] bg-[#140F0C] text-[#6E5F52]"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2 font-mono text-[10px]">
                        <span>0{idx + 1}</span>
                        {done && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                        {active && <span className="h-2 w-2 rounded-full bg-[#C89B5B]" />}
                      </div>
                      <p className="font-serif text-base font-medium">{step.label}</p>
                      <p className="text-[11px] mt-1 leading-snug opacity-80">{step.detail}</p>
                    </div>
                  );
                })}
              </div>

              {order.notes && (
                <p className="border-t border-[#2A1F18] pt-4 text-xs text-[#B5A494]">
                  <span className="font-semibold text-[#DFB87C] mr-2">Notes:</span>
                  {order.notes}
                </p>
              )}
            </div>
          )}
        </div>
      ) : null}

      <div className="text-center pt-4">
        <Link
          href="/#menu"
          className="text-xs font-medium text-[#B5A494] hover:text-[#DFB87C] transition-colors"
        >
          ← Back to Menu
        </Link>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto px-5 py-20 text-xs text-[#9C8B7B]">
          Loading order tracker...
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
