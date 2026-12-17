"use client";

import React, { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { Drink } from "@/types";
import { createDrink, deleteDrink, updateDrink } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn, INGREDIENT_COLOR_SWATCHES, STUDIO_IMAGE_PRESETS } from "@/lib/utils";
import { RatioBlueprint } from "@/components/RatioBlueprint";

const ingredientSchema = z.object({
  name: z.string().trim().min(1, "Ingredient name required").max(60),
  color: z
    .string()
    .trim()
    .regex(/^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,24})$/, "Use a hex color like #3D231A"),
  parts: z.coerce.number().gt(0, "Must be > 0").max(10, "Max 10 parts"),
});

export const drinkStudioSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
  description: z.string().max(500),
  tasting_notes: z.string().max(180),
  origin: z.string().trim().min(2, "Origin required").max(100),
  image_url: z.string().trim().min(1, "Select a studio photograph").max(240),
  category: z.enum(["espresso", "milk", "tea", "cold", "specialty"]),
  temperature: z.enum(["hot", "iced", "both"]),
  price_dollars: z.coerce.number().min(1, "Minimum $1.00").max(50, "Maximum $50.00"),
  is_featured: z.boolean(),
  flavor_profile: z.object({
    roast: z.coerce.number().min(1).max(5),
    sweetness: z.coerce.number().min(1).max(5),
    body: z.coerce.number().min(1).max(5),
    acidity: z.coerce.number().min(1).max(5),
  }),
  recipe: z.array(ingredientSchema).min(1, "Add at least one layer").max(8),
});

export type DrinkStudioFormValues = z.infer<typeof drinkStudioSchema>;

interface DrinkStudioModalProps {
  open: boolean;
  drink: Drink | null;
  onClose: () => void;
}

export function DrinkStudioModal({ open, drink, onClose }: DrinkStudioModalProps) {
  const { accessToken, can } = useAuth();
  const queryClient = useQueryClient();
  const isEditing = Boolean(drink);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DrinkStudioFormValues>({
    resolver: zodResolver(drinkStudioSchema),
    defaultValues: {
      title: "",
      description: "",
      tasting_notes: "Dark cocoa · Roasted almond · Silky",
      origin: "Ethiopia Yirgacheffe",
      image_url: "/images/cortado.jpg",
      category: "specialty",
      temperature: "hot",
      price_dollars: 5.75,
      is_featured: false,
      flavor_profile: { roast: 3, sweetness: 3, body: 4, acidity: 2 },
      recipe: [
        { name: "Double Espresso", color: "#3D231A", parts: 2 },
        { name: "Steamed Oat Milk", color: "#EFE2CE", parts: 3 },
        { name: "Microfoam", color: "#FBF7F0", parts: 0.8 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "recipe" });

  useEffect(() => {
    if (!open) return;
    if (drink) {
      reset({
        title: drink.title,
        description: drink.description,
        tasting_notes: drink.tasting_notes,
        origin: drink.origin,
        image_url: drink.image_url,
        category: drink.category,
        temperature: drink.temperature,
        price_dollars: Number((drink.price_cents / 100).toFixed(2)),
        is_featured: drink.is_featured,
        flavor_profile: drink.flavor_profile ?? { roast: 3, sweetness: 3, body: 3, acidity: 2 },
        recipe: drink.recipe.map((r, idx) => ({
          name: r.name || `Layer ${idx + 1}`,
          color: r.color,
          parts: r.parts,
        })),
      });
    } else {
      reset({
        title: "",
        description: "",
        tasting_notes: "Dark cocoa · Roasted almond · Silky",
        origin: "Ethiopia Yirgacheffe",
        image_url: "/images/cortado.jpg",
        category: "specialty",
        temperature: "hot",
        price_dollars: 5.75,
        is_featured: false,
        flavor_profile: { roast: 3, sweetness: 3, body: 4, acidity: 2 },
        recipe: [
          { name: "Double Espresso", color: "#3D231A", parts: 2 },
          { name: "Steamed Oat Milk", color: "#EFE2CE", parts: 3 },
          { name: "Microfoam", color: "#FBF7F0", parts: 0.8 },
        ],
      });
    }
  }, [open, drink, reset]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const saveMutation = useMutation({
    mutationFn: (values: DrinkStudioFormValues) => {
      if (!accessToken) throw new Error("Authentication required.");
      const payload = {
        title: values.title,
        description: values.description,
        tasting_notes: values.tasting_notes,
        origin: values.origin,
        image_url: values.image_url,
        category: values.category,
        temperature: values.temperature,
        price_cents: Math.round(values.price_dollars * 100),
        is_featured: values.is_featured,
        flavor_profile: values.flavor_profile,
        recipe: values.recipe,
      };
      return isEditing && drink
        ? updateDrink(accessToken, drink.id, payload)
        : createDrink(accessToken, payload);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["drinks"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace-drinks"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast.success(isEditing ? `Saved "${saved.title}"` : `Published "${saved.title}"`);
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || "Failed to save drink"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!accessToken || !drink) throw new Error("Authentication required.");
      return deleteDrink(accessToken, drink.id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["drinks"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace-drinks"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast.success(`Removed "${drink?.title}" from menu`);
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete drink"),
  });

  if (!open) return null;

  const liveRecipe = watch("recipe") ?? [];
  const selectedImage = watch("image_url");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col border border-[#2B2722] bg-[#161412] text-[#F4EFE6] shadow-2xl animate-modal-in overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2B2722] bg-[#11100E]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89B6E]">
              Menu &amp; Recipe Workbench
            </p>
            <h2 id="studio-modal-title" className="font-serif text-xl font-semibold mt-0.5">
              {isEditing ? `Edit: ${drink?.title}` : "Create Signature Drink"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio"
            className="p-1.5 text-[#9A9085] hover:text-[#F4EFE6] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#2B2722] bg-[#11100E] p-6 space-y-5">
            <RatioBlueprint
              recipe={liveRecipe.map((r) => ({
                name: r.name || "Layer",
                color: r.color || "#3D231A",
                parts: Number(r.parts) || 0,
              }))}
              totalVolumeMl={240}
              theme="dark"
            />

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#9A9085] mb-2">
                Studio Photograph
              </span>
              <div className="grid grid-cols-4 gap-2">
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setValue("image_url", preset.url, { shouldValidate: true })}
                    title={preset.label}
                    className={cn(
                      "aspect-[3/4] overflow-hidden border transition-all cursor-pointer",
                      selectedImage === preset.url
                        ? "border-[#C89B6E] ring-1 ring-[#C89B6E]"
                        : "border-[#2B2722] opacity-65 hover:opacity-100"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form
            id="drink-studio-form"
            onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
            className="lg:col-span-7 p-6 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="drink-title" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Drink Title
                </label>
                <input
                  id="drink-title"
                  type="text"
                  placeholder="e.g. Maple Pecan Cortado"
                  {...register("title")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-rose-400">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="drink-origin" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Origin / Estate
                </label>
                <input
                  id="drink-origin"
                  type="text"
                  {...register("origin")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="drink-price" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Base Price (USD)
                </label>
                <input
                  id="drink-price"
                  type="number"
                  step="0.05"
                  min="1"
                  max="50"
                  {...register("price_dollars")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm font-mono text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="drink-category" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Category
                </label>
                <select
                  id="drink-category"
                  {...register("category")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                >
                  <option value="espresso">Espresso</option>
                  <option value="milk">Milk &amp; Lattes</option>
                  <option value="tea">Tea &amp; Matcha</option>
                  <option value="cold">Cold Brew</option>
                  <option value="specialty">Specialty</option>
                </select>
              </div>

              <div>
                <label htmlFor="drink-temp" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Temperature
                </label>
                <select
                  id="drink-temp"
                  {...register("temperature")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                >
                  <option value="hot">Hot Only</option>
                  <option value="iced">Iced Only</option>
                  <option value="both">Hot or Iced</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="drink-notes" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Tasting Notes
                </label>
                <input
                  id="drink-notes"
                  type="text"
                  placeholder="Dark cocoa · Toasted hazelnut · Velvety"
                  {...register("tasting_notes")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="drink-description" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9A9085] mb-1">
                  Editorial Description
                </label>
                <textarea
                  id="drink-description"
                  rows={2}
                  {...register("description")}
                  className="w-full border border-[#2F2A25] bg-[#1D1A17] px-3 py-2 text-sm text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {(["roast", "sweetness", "body", "acidity"] as const).map((metric) => (
                <div key={metric} className="border border-[#2B2722] bg-[#11100E] p-2.5">
                  <div className="flex justify-between font-mono text-[10px] uppercase text-[#9A9085] mb-1">
                    <span>{metric}</span>
                    <span className="text-[#F4EFE6]">{watch(`flavor_profile.${metric}`)}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    {...register(`flavor_profile.${metric}`)}
                    className="w-full accent-[#C89B6E] cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9A9085]">
                  Recipe Components (Bottom → Top)
                </span>
                <button
                  type="button"
                  disabled={fields.length >= 8}
                  onClick={() => append({ name: "Cold Foam", color: "#FBF7F0", parts: 1 })}
                  className="inline-flex items-center gap-1 border border-[#C89B6E]/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#C89B6E] hover:bg-[#C89B6E]/10 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Add Layer
                </button>
              </div>

              <div className="space-y-2.5">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="border border-[#2B2722] bg-[#11100E] p-3 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6">
                        <input
                          type="text"
                          placeholder="Ingredient name"
                          aria-label={`Ingredient ${index + 1} name`}
                          {...register(`recipe.${index}.name`)}
                          className="w-full border border-[#2F2A25] bg-[#1D1A17] px-2.5 py-1.5 text-xs text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="10"
                          aria-label={`Ingredient ${index + 1} parts`}
                          {...register(`recipe.${index}.parts`)}
                          className="w-full border border-[#2F2A25] bg-[#1D1A17] px-2.5 py-1.5 text-xs font-mono text-[#F4EFE6] focus:border-[#C89B6E] focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="color"
                          aria-label={`Ingredient ${index + 1} color`}
                          value={liveRecipe[index]?.color || "#3D231A"}
                          onChange={(e) =>
                            setValue(`recipe.${index}.color`, e.target.value, {
                              shouldValidate: true,
                            })
                          }
                          className="h-7 w-full border border-[#2F2A25] bg-[#1D1A17] p-0.5 cursor-pointer"
                        />
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <button
                          type="button"
                          disabled={fields.length <= 1}
                          onClick={() => remove(index)}
                          aria-label={`Remove layer ${index + 1}`}
                          className="p-1 text-[#9A9085] hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {INGREDIENT_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={() =>
                            setValue(`recipe.${index}.color`, sw.hex, { shouldValidate: true })
                          }
                          className="h-3.5 w-3.5 border border-white/25 hover:scale-125 transition-transform cursor-pointer"
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </form>
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[#2B2722] bg-[#11100E]">
          <div>
            {isEditing && can("delete:drinks") && (
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
                className="inline-flex items-center gap-1.5 border border-rose-500/40 px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleteMutation.isPending ? "Removing..." : "Delete Drink"}
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#3A352F] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[#B8AFA3] hover:text-[#F4EFE6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="drink-studio-form"
              disabled={saveMutation.isPending}
              className="bg-[#F4EFE6] text-[#11100E] px-5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:bg-[#E5DCCF] disabled:opacity-60 cursor-pointer"
            >
              {saveMutation.isPending
                ? "Saving..."
                : isEditing
                  ? "Save Specification"
                  : "Publish Drink"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
