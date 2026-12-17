"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Coffee,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Sliders,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Drink, Order, OrderStatus } from "@/types";
import { fetchAnalytics, fetchDrinks, fetchOrders, updateOrderStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn, formatElapsedTimer, formatPrice, STATUS_LABELS } from "@/lib/utils";
import { RatioBlueprint } from "@/components/RatioBlueprint";
import { DrinkStudioModal } from "@/components/DrinkStudioModal";

type WorkspaceTab = "kds" | "recipes" | "catalog" | "analytics";

export default function StaffWorkspacePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, accessToken, isLoading, isStaff, can, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("kds");
  const [kdsFilter, setKdsFilter] = useState<"active" | "completed" | "all">("active");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingDrink, setEditingDrink] = useState<Drink | null>(null);
  const [expandedRecipes, setExpandedRecipes] = useState<Record<number, boolean>>({});

  const toggleRecipe = (orderId: number) => {
    setExpandedRecipes((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const canViewOrders = can("get:orders");
  const canUpdateOrders = can("patch:orders");
  const canViewDetail = can("get:drinks-detail");
  const canManageMenu = can("post:drinks") || can("patch:drinks");
  const canViewAnalytics = can("get:analytics");

  const {
    data: orders,
    isLoading: ordersLoading,
    isFetching: ordersFetching,
    refetch: refetchOrders,
  } = useQuery({
    queryKey: ["orders", accessToken],
    queryFn: () => fetchOrders(accessToken!),
    enabled: Boolean(accessToken && canViewOrders),
    refetchInterval: 12_000,
  });

  const { data: drinks, isLoading: drinksLoading } = useQuery({
    queryKey: ["workspace-drinks", accessToken],
    queryFn: () => fetchDrinks(accessToken, true),
    enabled: Boolean(accessToken && canViewDetail),
  });

  const { data: analytics } = useQuery({
    queryKey: ["analytics", accessToken],
    queryFn: () => fetchAnalytics(accessToken!),
    enabled: Boolean(accessToken && canViewAnalytics),
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, nextStatus }: { orderId: number; nextStatus: OrderStatus }) =>
      updateOrderStatus(accessToken!, orderId, nextStatus),
    onMutate: async ({ orderId, nextStatus }) => {
      await queryClient.cancelQueries({ queryKey: ["orders", accessToken] });
      const prev = queryClient.getQueryData<Order[]>(["orders", accessToken]);
      queryClient.setQueryData<Order[]>(["orders", accessToken], (list) =>
        list?.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      return { prev };
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["orders", accessToken], ctx.prev);
      toast.error(err.message || "Failed to update ticket");
    },
    onSuccess: (updated) => {
      toast.success(`${updated.order_code}: ${STATUS_LABELS[updated.status]}`);
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders", accessToken] });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#11100E] text-[#F4EFE6] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
        Verifying session...
      </div>
    );
  }

  if (!isStaff || !user) {
    return (
      <div className="min-h-screen bg-[#11100E] text-[#F4EFE6] flex items-center justify-center px-6">
        <div className="max-w-md w-full border border-[#2B2722] bg-[#161412] p-10 text-center space-y-5">
          <Lock className="mx-auto h-7 w-7 text-[#C89B6E]" />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
              Restricted Operations Area
            </p>
            <h1 className="font-serif text-2xl font-medium mt-2">Staff Authentication Required</h1>
            <p className="text-xs text-[#9A9085] mt-2 leading-relaxed">
              Sign in with a Barista or Manager account to access the Kitchen Display System, house
              recipe specifications, and menu workbench.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              href="/login"
              className="w-full py-3 bg-[#F4EFE6] text-[#11100E] font-mono text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#E5DCCF]"
            >
              Sign In to Staff Portal
            </Link>
            <Link
              href="/"
              className="w-full py-2.5 border border-[#2B2722] text-[#9A9085] font-mono text-[11px] uppercase tracking-[0.16em] hover:text-[#F4EFE6]"
            >
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeOrdersCount = (orders ?? []).filter(
    (o) => o.status === "pending" || o.status === "preparing" || o.status === "ready"
  ).length;

  const filteredOrders = (orders ?? []).filter((o) => {
    if (kdsFilter === "active") {
      return o.status === "pending" || o.status === "preparing" || o.status === "ready";
    }
    if (kdsFilter === "completed") {
      return o.status === "completed" || o.status === "cancelled";
    }
    return true;
  });

  const maxTopCount = Math.max(1, ...(analytics?.top_drinks.map((d) => d.order_count) ?? [1]));

  return (
    <div className="min-h-screen bg-[#120D0A] text-[#F4ECE2] flex flex-col lg:flex-row">
      <aside className="lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto shrink-0 border-b lg:border-b-0 lg:border-r border-[#2A1F18] bg-[#16100C] flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-[#2A1F18] flex items-center justify-between">
            <div>
              <span className="font-serif text-lg font-semibold tracking-tight block">
                RoastCraft
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C89B5B]">
                Bar Operations
              </span>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-500" title="Live connected" />
          </div>

          <div className="px-6 py-4 border-b border-[#2A1F18] bg-[#140F0C]">
            <p className="text-sm font-medium text-[#F4ECE2]">{user.full_name}</p>
            <p className="font-mono text-[10px] text-[#8E7D6D] truncate">{user.email}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="rounded-md text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 border border-[#C89B5B]/45 bg-[#241B15] text-[#DFB87C]">
                {user.role}
              </span>
            </div>
          </div>

          <nav className="p-3 space-y-1" aria-label="Workspace navigation">
            <button
              type="button"
              onClick={() => setActiveTab("kds")}
              className={cn(
                "w-full rounded-lg flex items-center justify-between px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "kds"
                  ? "bg-[#241B15] text-[#F4ECE2] border border-[#3B2D23]"
                  : "text-[#9C8B7B] hover:text-[#F4ECE2] hover:bg-[#1D1510]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="h-4 w-4 text-[#C89B5B]" />
                Bar Display (KDS)
              </span>
              <span className="rounded-sm font-mono text-[10px] bg-[#C89B5B] text-[#120D0A] px-1.5 py-0.5 font-semibold">
                {activeOrdersCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("recipes")}
              className={cn(
                "w-full rounded-lg flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "recipes"
                  ? "bg-[#241B15] text-[#F4ECE2] border border-[#3B2D23]"
                  : "text-[#9C8B7B] hover:text-[#F4ECE2] hover:bg-[#1D1510]"
              )}
            >
              <BookOpen className="h-4 w-4 text-[#C89B5B]" />
              House Recipe Book
            </button>

            {canManageMenu && (
              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                className={cn(
                  "w-full rounded-lg flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "catalog"
                    ? "bg-[#241B15] text-[#F4ECE2] border border-[#3B2D23]"
                    : "text-[#9C8B7B] hover:text-[#F4ECE2] hover:bg-[#1D1510]"
                )}
              >
                <Sliders className="h-4 w-4 text-[#C89B5B]" />
                Menu Studio
              </button>
            )}

            {canViewAnalytics && (
              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                className={cn(
                  "w-full rounded-lg flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "analytics"
                    ? "bg-[#241B15] text-[#F4ECE2] border border-[#3B2D23]"
                    : "text-[#9C8B7B] hover:text-[#F4ECE2] hover:bg-[#1D1510]"
                )}
              >
                <BarChart3 className="h-4 w-4 text-[#C89B5B]" />
                Sales &amp; Analytics
              </button>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-[#2A1F18] space-y-1.5">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#9C8B7B] hover:bg-[#1D1510] hover:text-[#F4ECE2] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Storefront View
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="w-full rounded-lg flex items-center gap-2 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
        {activeTab === "kds" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26221E] pb-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
                  Live Kitchen Display System
                </p>
                <h1 className="font-serif text-3xl font-medium mt-1">Espresso Bar Queue</h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex rounded-lg border border-[#2E221B] bg-[#18120E] p-0.5">
                  {(["active", "completed", "all"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setKdsFilter(f)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                        kdsFilter === f
                          ? "bg-[#C89B5B] text-[#120D0A] font-semibold"
                          : "text-[#9C8B7B] hover:text-[#F4ECE2]"
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void refetchOrders()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E221B] bg-[#18120E] px-3 py-1.5 text-xs font-medium text-[#B5A494] hover:border-[#C89B5B]/60 hover:text-[#F4ECE2] cursor-pointer"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", ordersFetching && "animate-spin")} />
                  Sync
                </button>
              </div>
            </div>

            {ordersLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-72 border border-[#26221E] bg-[#161412] animate-pulse" />
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="border border-dashed border-[#2B2722] py-20 text-center space-y-2">
                <Coffee className="mx-auto h-6 w-6 text-[#6B6258]" />
                <p className="font-serif text-xl text-[#D4CBC0]">Bar queue is clear</p>
                <p className="font-mono text-xs text-[#7D746A]">
                  New customer orders from the storefront appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredOrders.map((order) => {
                  const nextAction =
                    order.status === "pending"
                      ? { status: "preparing" as OrderStatus, label: "Start Brewing" }
                      : order.status === "preparing"
                        ? { status: "ready" as OrderStatus, label: "Ready for Pickup" }
                        : order.status === "ready"
                          ? { status: "completed" as OrderStatus, label: "Mark Picked Up" }
                          : null;

                  const isPending = order.status === "pending";
                  const statusDotClass =
                    order.status === "pending"
                      ? "bg-amber-400"
                      : order.status === "preparing"
                        ? "bg-sky-400"
                        : order.status === "ready"
                          ? "bg-emerald-400"
                          : "bg-[#6E5F52]";

                  const milkLabel =
                    order.milk === "none"
                      ? "No milk"
                      : `${order.milk.charAt(0).toUpperCase()}${order.milk.slice(1)} milk`;
                  const isCustomMilk = order.milk === "oat" || order.milk === "almond";
                  const isCustomShots = order.espresso_shots !== 2;

                  return (
                    <article
                      key={order.id}
                      className={cn(
                        "relative flex flex-col rounded-xl border bg-[#1B1410]",
                        isPending ? "border-[#C89B5B]/70" : "border-[#2D211A]"
                      )}
                    >
                      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#261C16]">
                        <div className="flex items-center gap-2.5 text-xs">
                          <span className="font-mono font-semibold text-[#F4ECE2]">
                            {order.order_code}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#B5A494]">
                            <span className={cn("h-1.5 w-1.5 rounded-full", statusDotClass)} />
                            {STATUS_LABELS[order.status]}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9C8B7B]">
                          <Clock className="h-3 w-3 text-[#C89B5B]" />
                          {formatElapsedTimer(order.created_at, nowMs)}
                        </span>
                      </div>

                      <div className="flex-1 px-5 py-4 space-y-3.5">
                        <div>
                          <h2 className="font-serif text-[22px] font-medium text-[#F4ECE2] leading-snug">
                            <span className="font-mono text-base text-[#DFB87C] mr-1.5">
                              {order.quantity}x
                            </span>
                            {order.drink_title}
                          </h2>
                          <p className="text-xs text-[#9C8B7B] mt-1">{order.customer_name}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B5A494]">
                          <span className="capitalize">{order.size}</span>
                          <span className="text-[#4B3A2E]">/</span>
                          <span className="capitalize">{order.temperature}</span>
                          <span className="text-[#4B3A2E]">/</span>
                          <span className={cn(isCustomMilk && "text-[#DFB87C] font-medium")}>
                            {milkLabel}
                          </span>
                          <span className="text-[#4B3A2E]">/</span>
                          <span className={cn(isCustomShots && "text-[#DFB87C] font-medium")}>
                            {order.espresso_shots} {order.espresso_shots === 1 ? "shot" : "shots"}
                          </span>
                        </div>

                        {order.notes && (
                          <p className="text-xs text-[#CBBBA9] leading-relaxed">
                            <span className="text-[#8E7D6D] mr-1.5">Note:</span>
                            {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="relative border-t border-[#261C16]">
                        <button
                          type="button"
                          onClick={() => toggleRecipe(order.id)}
                          aria-expanded={Boolean(expandedRecipes[order.id])}
                          className="w-full flex items-center justify-between px-5 py-2.5 text-xs text-[#9C8B7B] hover:text-[#F4ECE2] transition-colors cursor-pointer"
                        >
                          <span>Recipe ({order.custom_recipe.length})</span>
                          <ChevronDown
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-200",
                              expandedRecipes[order.id] && "rotate-180"
                            )}
                          />
                        </button>
                        {expandedRecipes[order.id] && (
                          <div className="absolute left-4 right-4 top-full z-20 mt-1 rounded-xl border border-[#3A2C22] bg-[#140F0C] p-4 shadow-2xl space-y-2">
                            {order.custom_recipe.map((layer, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between text-xs"
                              >
                                <span className="text-[#D8C9B8]">{layer.name}</span>
                                <span className="font-mono text-[11px] text-[#8E7D6D]">
                                  {layer.parts} pt
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {canUpdateOrders && nextAction && (
                        <div className="px-5 pb-4 pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              statusMutation.mutate({
                                orderId: order.id,
                                nextStatus: nextAction.status,
                              })
                            }
                            className="flex-1 h-10 rounded-lg bg-[#C89B5B] text-[#120D0A] text-xs font-semibold hover:bg-[#DFB87C] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                          >
                            {nextAction.status === "completed" ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#120D0A]" />
                            ) : (
                              <ArrowRight className="h-3.5 w-3.5" />
                            )}
                            {nextAction.label}
                          </button>
                          {(order.status === "pending" || order.status === "preparing") && (
                            <button
                              type="button"
                              aria-label={`Cancel ${order.order_code}`}
                              onClick={() =>
                                statusMutation.mutate({
                                  orderId: order.id,
                                  nextStatus: "cancelled",
                                })
                              }
                              className="h-10 px-3 rounded-lg border border-[#2E221B] text-[#8E7D6D] hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "recipes" && (
          <div className="space-y-6">
            <div className="border-b border-[#26221E] pb-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
                Bar Specifications
              </p>
              <h1 className="font-serif text-3xl font-medium mt-1">House Recipe Book</h1>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {drinks?.map((drink) => (
                <div
                  key={drink.id}
                  className="border border-[#2B2722] bg-[#161412] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="h-16 w-12 shrink-0 overflow-hidden border border-[#2B2722]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={drink.image_url}
                          alt={drink.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#C89B6E]">
                          {drink.origin} · {drink.temperature}
                        </p>
                        <h2 className="font-serif text-xl font-medium">{drink.title}</h2>
                        <p className="text-xs text-[#9A9085]">{drink.tasting_notes}</p>
                      </div>
                    </div>
                    {canManageMenu && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDrink(drink);
                          setStudioOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 border border-[#2B2722] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#B8AFA3] hover:text-[#F4EFE6] hover:border-[#C89B6E] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    )}
                  </div>
                  <RatioBlueprint recipe={drink.recipe} totalVolumeMl={240} theme="dark" />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "catalog" && canManageMenu && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26221E] pb-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
                  Catalog Management
                </p>
                <h1 className="font-serif text-3xl font-medium mt-1">Menu Studio</h1>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingDrink(null);
                  setStudioOpen(true);
                }}
                className="inline-flex items-center gap-2 bg-[#F4EFE6] text-[#11100E] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#E5DCCF] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                New Drink Spec
              </button>
            </div>

            <div className="border border-[#2B2722] bg-[#161412] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#26221E] bg-[#1C1916] font-mono text-[10px] uppercase tracking-wider text-[#8E8479]">
                  <tr>
                    <th className="py-3.5 px-5">Beverage</th>
                    <th className="py-3.5 px-4">Origin</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Layers</th>
                    <th className="py-3.5 px-4 text-right">Base Price</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#231F1B]">
                  {drinksLoading ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#8E8479] font-mono">
                        Loading catalog...
                      </td>
                    </tr>
                  ) : (
                    drinks?.map((drink) => (
                      <tr key={drink.id} className="hover:bg-[#1B1815] transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-9 shrink-0 overflow-hidden border border-[#2B2722]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={drink.image_url}
                                alt={drink.title}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-serif text-sm font-medium text-[#F4EFE6]">
                                {drink.title}
                              </p>
                              <p className="text-[11px] text-[#8E8479]">{drink.tasting_notes}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#B8AFA3]">{drink.origin}</td>
                        <td className="py-3.5 px-4 font-mono uppercase text-[10px] text-[#9A9085]">
                          {drink.category} · {drink.temperature}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#B8AFA3]">
                          {drink.recipe.length} components
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-[#F4EFE6]">
                          {formatPrice(drink.price_cents)}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDrink(drink);
                              setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 border border-[#322D27] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#D4CBC0] hover:border-[#C89B6E] hover:text-[#F4EFE6] cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "analytics" && canViewAnalytics && (
          <div className="space-y-8">
            <div className="border-b border-[#26221E] pb-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
                Sales Overview
              </p>
              <h1 className="font-serif text-3xl font-medium mt-1">Sales &amp; Bar Performance</h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Gross Revenue",
                  value: analytics ? formatPrice(analytics.total_revenue_cents) : "...",
                  sub: analytics ? `Avg ticket ${formatPrice(analytics.average_order_cents)}` : "",
                },
                {
                  label: "Active Tickets",
                  value: analytics ? String(analytics.active_orders) : "...",
                  sub: analytics ? `${analytics.total_orders} total orders` : "",
                },
                {
                  label: "Fulfilled Pours",
                  value: analytics ? String(analytics.completed_orders) : "...",
                  sub: "Completed at bar",
                },
                {
                  label: "Active Catalog",
                  value: analytics ? String(analytics.total_drinks) : "...",
                  sub: "Published specs",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-[#2B2722] bg-[#161412] p-5 space-y-2"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8479]">
                    {stat.label}
                  </p>
                  <p className="font-mono text-2xl font-semibold text-[#F4EFE6]">{stat.value}</p>
                  <p className="text-xs text-[#7D746A]">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 border border-[#2B2722] bg-[#161412] p-6 space-y-4">
                <h2 className="font-serif text-xl font-medium">Top Selling Beverages</h2>
                <div className="space-y-4">
                  {analytics?.top_drinks.map((item) => (
                    <div key={item.drink_title} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#F4EFE6]">{item.drink_title}</span>
                        <span className="font-mono text-[#9A9085]">
                          {item.order_count} cups ·{" "}
                          <strong className="text-[#C89B6E]">
                            {formatPrice(item.revenue_cents)}
                          </strong>
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#24201C]">
                        <div
                          className="h-full bg-[#C89B6E] transition-all duration-500"
                          style={{
                            width: `${Math.round((item.order_count / maxTopCount) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 border border-[#2B2722] bg-[#161412] p-6 space-y-4">
                <h2 className="font-serif text-xl font-medium">Pipeline Breakdown</h2>
                <div className="divide-y divide-[#26221E]">
                  {(["pending", "preparing", "ready", "completed", "cancelled"] as const).map(
                    (st) => (
                      <div key={st} className="py-3 flex items-center justify-between text-xs">
                        <span className="text-[#B8AFA3]">{STATUS_LABELS[st]}</span>
                        <span className="font-mono font-semibold text-[#F4EFE6]">
                          {analytics?.status_breakdown[st] ?? 0}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <DrinkStudioModal
        open={studioOpen}
        drink={editingDrink}
        onClose={() => setStudioOpen(false)}
      />
    </div>
  );
}
