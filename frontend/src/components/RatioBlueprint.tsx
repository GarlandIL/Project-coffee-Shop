"use client";

import React from "react";
import type { ShortIngredient } from "@/types";
import { cn } from "@/lib/utils";

interface RatioBlueprintProps {
  recipe: ShortIngredient[];
  totalVolumeMl?: number;
  theme?: "light" | "dark";
  className?: string;
}

export function RatioBlueprint({
  recipe,
  totalVolumeMl = 240,
  theme = "dark",
  className,
}: RatioBlueprintProps) {
  const valid = recipe.filter((item) => item.parts > 0);
  const totalParts = valid.reduce((sum, item) => sum + item.parts, 0) || 1;
  const isDark = theme === "dark";

  const layers = valid.map((item, idx) => {
    const ratio = item.parts / totalParts;
    return {
      ...item,
      index: idx,
      pct: Math.round(ratio * 100),
      ml: Math.round(ratio * totalVolumeMl),
      heightPct: ratio * 100,
    };
  });

  const hasHiddenNames = valid.some((item) => !item.name);

  return (
    <div
      className={cn(
        "rounded-xl border p-5",
        isDark
          ? "border-[#32251D] bg-[#140F0C] text-[#F4ECE2]"
          : "border-[#E2DBD0] bg-[#FBF9F5] text-[#1A1714]",
        className
      )}
    >
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-current/10">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C89B5B]">
          Pour Ratio Breakdown
        </span>
        <span className="font-mono text-xs opacity-75">{totalVolumeMl} mL</span>
      </div>

      <div className="grid grid-cols-12 gap-5 items-center">
        <div className="col-span-5 flex items-stretch justify-center gap-2.5">
          <div className="flex flex-col justify-between py-1 font-mono text-[10px] opacity-50 select-none text-right">
            <span>{totalVolumeMl}mL</span>
            <span>{Math.round(totalVolumeMl * 0.5)}mL</span>
            <span>0mL</span>
          </div>

          <div
            className={cn(
              "relative w-24 h-48 rounded-b-xl border flex flex-col-reverse overflow-hidden",
              isDark ? "border-[#4C3A2E] bg-[#1D1510]" : "border-[#1A1714]/35 bg-[#F2ECE2]"
            )}
            role="img"
            aria-label={`Pour ratio breakdown with ${layers.length} layers`}
          >
            {layers.map((layer) => (
              <div
                key={`${layer.index}-${layer.color}`}
                style={{
                  height: `${layer.heightPct}%`,
                  backgroundColor: layer.color,
                }}
                className="w-full transition-all duration-500 ease-out border-t border-black/15 first:border-t-0"
                title={
                  layer.name
                    ? `${layer.name}: ${layer.pct}% (${layer.ml} mL)`
                    : `Layer ${layer.index + 1}: ${layer.pct}% (${layer.ml} mL)`
                }
              />
            ))}
            <div className="pointer-events-none absolute inset-y-0 left-2 w-1.5 bg-white/15 rounded-full" />
          </div>
        </div>

        <div className="col-span-7 space-y-2.5">
          {[...layers].reverse().map((layer) => (
            <div
              key={`${layer.index}-${layer.color}-spec`}
              className={cn(
                "flex items-center justify-between gap-2 pb-2 border-b last:border-b-0 last:pb-0",
                isDark ? "border-[#2A1F18]" : "border-[#E8E2D8]"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                  style={{ backgroundColor: layer.color }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">
                    {layer.name ?? `Component 0${layer.index + 1}`}
                  </p>
                  <p className="font-mono text-[10px] opacity-60">
                    {layer.parts} {layer.parts === 1 ? "part" : "parts"}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono shrink-0">
                <span className="block text-xs font-semibold text-[#DFB87C]">{layer.pct}%</span>
                <span className="block text-[10px] opacity-60">{layer.ml} mL</span>
              </div>
            </div>
          ))}

          {hasHiddenNames && (
            <p className="pt-2 text-[11px] leading-relaxed text-[#9C8B7B]">
              Sign in with a staff account to view full ingredient names.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
