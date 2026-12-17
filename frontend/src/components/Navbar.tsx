"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, Search, ShoppingBag, User } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useBag } from "@/lib/bag-context";
import { cn } from "@/lib/utils";
import { BagDrawer } from "@/components/BagDrawer";
import { CommandSearch } from "@/components/CommandSearch";
import type { Drink } from "@/types";

export function Navbar({ onSelectDrink }: { onSelectDrink?: (drink: Drink) => void }) {
  const pathname = usePathname();
  const { user, isAuthenticated, isStaff, logout } = useAuth();
  const { itemCount, setBagOpen } = useBag();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/workspace")) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname]);

  if (pathname.startsWith("/workspace")) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#120D0A]/88 backdrop-blur-md border-b border-[#2A1F18]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C89B5B] shadow-[0_0_12px_rgba(200,155,91,0.55)] transition-transform group-hover:scale-110" />
            <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#F4ECE2]">
              RoastCraft
            </span>
            <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#C89B5B] ml-0.5">
              Reserve
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm" aria-label="Primary navigation">
            <Link
              href="/#menu"
              className={cn(
                "transition-colors",
                pathname === "/"
                  ? "text-[#F4ECE2] font-medium"
                  : "text-[#A79686] hover:text-[#F4ECE2]"
              )}
            >
              Menu
            </Link>
            <Link
              href="/track"
              className={cn(
                "transition-colors",
                pathname === "/track"
                  ? "text-[#F4ECE2] font-medium"
                  : "text-[#A79686] hover:text-[#F4ECE2]"
              )}
            >
              Track Order
            </Link>
            {isStaff && (
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1 text-[#DFB87C] font-medium hover:text-[#F4ECE2] transition-colors"
              >
                Bar Workspace
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search menu"
              className="inline-flex items-center gap-2 rounded-lg border border-[#32251D] bg-[#1B1410] px-3 py-1.5 text-xs text-[#B5A494] hover:border-[#C89B5B]/60 hover:text-[#F4ECE2] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#C89B5B]" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#32251D] bg-[#1B1410] px-3 py-1.5 text-xs font-medium text-[#F4ECE2] hover:border-[#C89B5B]/60 transition-colors cursor-pointer"
              aria-label={`Open shopping bag with ${itemCount} items`}
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#C89B5B]" />
              <span className="hidden sm:inline">Order Bag</span>
              <span className="font-mono text-[11px] bg-[#C89B5B] text-[#120D0A] font-semibold px-1.5 py-0.5 rounded-sm min-w-[20px] text-center">
                {itemCount}
              </span>
            </button>

            {isAuthenticated && user ? (
              <div className="flex items-center gap-2 pl-1">
                {isStaff ? (
                  <Link
                    href="/workspace"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#241B15] border border-[#C89B5B]/40 px-3 py-1.5 text-xs font-medium text-[#F4ECE2] hover:border-[#C89B5B]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="hidden sm:inline">{user.full_name.split(" ")[0]}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#DFB87C]">
                      {user.role}
                    </span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#D8C9B8]">
                    <User className="h-3.5 w-3.5 text-[#C89B5B]" />
                    <span className="hidden sm:inline">{user.full_name.split(" ")[0]}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-1.5 text-[#9C8B7B] hover:text-[#F4ECE2] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-lg bg-[#C89B5B] px-3.5 py-1.5 text-xs font-semibold text-[#120D0A] hover:bg-[#DFB87C] transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        <nav
          className="flex md:hidden items-center justify-center gap-6 border-t border-[#221913] px-5 py-2 text-xs"
          aria-label="Mobile navigation"
        >
          <Link
            href="/#menu"
            className={cn(
              pathname === "/" ? "text-[#DFB87C] font-medium" : "text-[#A79686]"
            )}
          >
            Menu
          </Link>
          <Link
            href="/track"
            className={cn(
              pathname === "/track" ? "text-[#DFB87C] font-medium" : "text-[#A79686]"
            )}
          >
            Track Order
          </Link>
          {isStaff && (
            <Link href="/workspace" className="inline-flex items-center gap-1 text-[#DFB87C] font-medium">
              Bar Workspace
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
        </nav>
      </header>

      <BagDrawer />
      <CommandSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectDrink={onSelectDrink}
      />
    </>
  );
}
