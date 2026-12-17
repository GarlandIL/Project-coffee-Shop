"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspace = pathname.startsWith("/workspace");

  if (isWorkspace) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#120D0A] text-[#F4ECE2]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#2A1F18] bg-[#0E0A08] mt-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs text-[#9C8B7B]">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#C89B5B]" />
              <span className="font-serif text-xl font-semibold text-[#F4ECE2] tracking-tight">
                RoastCraft Reserve
              </span>
            </div>
            <p className="max-w-sm leading-relaxed text-[#8E7D6D]">
              Small-batch single-origin lots roasted in-house and pulled to exact crema and milk
              ratios. Crafted fresh at the walnut bar.
            </p>
          </div>
          <div className="md:col-span-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C89B5B]">
              Roastery Hours
            </p>
            <p>Mon – Fri · 07:00 – 19:00</p>
            <p>Sat – Sun · 08:00 – 18:00</p>
          </div>
          <div className="md:col-span-4 space-y-2 md:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C89B5B]">
              Explore
            </p>
            <div className="flex md:justify-end gap-6 text-[#C4B4A4]">
              <Link href="/#menu" className="hover:text-[#DFB87C] transition-colors">
                Menu
              </Link>
              <Link href="/track" className="hover:text-[#DFB87C] transition-colors">
                Track Order
              </Link>
              <Link href="/login" className="hover:text-[#DFB87C] transition-colors">
                Staff Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
