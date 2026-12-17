"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const profile =
        tab === "login"
          ? await login(email, password)
          : await register(fullName, email, password);

      toast.success(`Welcome back, ${profile.full_name}`);
      if (profile.role === "barista" || profile.role === "manager") {
        router.push("/workspace");
      } else {
        router.push("/");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const prefillStaff = (staffEmail: string, staffPass: string) => {
    setTab("login");
    setEmail(staffEmail);
    setPassword(staffPass);
    setErrorMsg(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#30241C] bg-[#1B1410] overflow-hidden shadow-2xl">
        <div className="hidden lg:flex lg:col-span-5 relative bg-[#120D0A] flex-col justify-between p-10 text-[#F4ECE2]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/mocha.jpg"
            alt="RoastCraft Reserve Midnight Dark Mocha"
            className="absolute inset-0 h-full w-full object-cover opacity-40 brightness-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120D0A] via-[#120D0A]/40 to-transparent" />
          <div className="relative z-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#DFB87C]">
              RoastCraft Reserve
            </span>
            <h1 className="font-serif text-3xl font-medium mt-3 leading-snug">
              Member ordering &amp; behind-the-bar workspace.
            </h1>
          </div>
          <div className="relative z-10 space-y-2 border-t border-white/15 pt-5 text-xs text-[#CBBBA9]">
            <p className="flex items-center gap-2 font-medium text-[#DFB87C]">
              <Lock className="h-3.5 w-3.5" />
              Signed JWT · Role-Based Access
            </p>
            <p className="leading-relaxed opacity-85">
              Baristas and managers sign in here to enter the live Kitchen Display System, house
              recipe book, and menu studio.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-7 sm:p-11 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            <div className="flex items-center gap-6 border-b border-[#2A1F18]">
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setErrorMsg(null);
                }}
                className={cn(
                  "pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer",
                  tab === "login"
                    ? "border-[#C89B5B] text-[#F4ECE2]"
                    : "border-transparent text-[#8E7D6D] hover:text-[#F4ECE2]"
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setErrorMsg(null);
                }}
                className={cn(
                  "pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer",
                  tab === "register"
                    ? "border-[#C89B5B] text-[#F4ECE2]"
                    : "border-transparent text-[#8E7D6D] hover:text-[#F4ECE2]"
                )}
              >
                Create Account
              </button>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-medium text-[#F4ECE2]">
                {tab === "login" ? "Sign in to RoastCraft" : "Create your member account"}
              </h2>
              <p className="text-xs text-[#9C8B7B] mt-1">
                {tab === "login"
                  ? "Barista and manager accounts open the Bar Operations Workspace automatically."
                  : "Save your pickup name for faster Reserve ordering."}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-[#32251D] bg-[#140F0C] px-3.5 py-2.5 text-sm text-[#F4ECE2] placeholder:text-[#6D5E51] focus:border-[#C89B5B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#32251D] bg-[#140F0C] px-3.5 py-2.5 text-sm text-[#F4ECE2] placeholder:text-[#6D5E51] focus:border-[#C89B5B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#9C8B7B] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-[#32251D] bg-[#140F0C] px-3.5 py-2.5 text-sm text-[#F4ECE2] placeholder:text-[#6D5E51] focus:border-[#C89B5B] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#C89B5B] text-[#120D0A] text-sm font-semibold hover:bg-[#DFB87C] disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <span>
                  {submitting
                    ? "Authenticating..."
                    : tab === "login"
                      ? "Sign In"
                      : "Create Account"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="border-t border-[#2A1F18] pt-6 space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9C8B7B]">
              <KeyRound className="h-3.5 w-3.5 text-[#C89B5B]" />
              Staff Demo Accounts
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => prefillStaff("barista@roastcraft.co", "RoastBarista!2026")}
                className="rounded-xl border border-[#32251D] bg-[#140F0C] px-3.5 py-2.5 text-left hover:border-[#C89B5B] transition-colors cursor-pointer"
              >
                <span className="block text-xs font-semibold text-[#F4ECE2]">
                  Barista · Kenji Sato
                </span>
                <span className="block font-mono text-[10px] text-[#9C8B7B] mt-0.5">
                  barista@roastcraft.co
                </span>
                <span className="block text-[10px] text-[#C89B5B] mt-1">
                  Bar Queue (KDS) + Full Recipes
                </span>
              </button>

              <button
                type="button"
                onClick={() => prefillStaff("manager@roastcraft.co", "RoastManager!2026")}
                className="rounded-xl border border-[#32251D] bg-[#140F0C] px-3.5 py-2.5 text-left hover:border-[#C89B5B] transition-colors cursor-pointer"
              >
                <span className="block text-xs font-semibold text-[#F4ECE2]">
                  Manager · Clara Lindqvist
                </span>
                <span className="block font-mono text-[10px] text-[#9C8B7B] mt-0.5">
                  manager@roastcraft.co
                </span>
                <span className="block text-[10px] text-[#C89B5B] mt-1">
                  Full RBAC · Menu Studio + Analytics
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
