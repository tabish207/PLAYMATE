"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Mail, User, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  function getNextPath(): string {
    if (typeof window === "undefined") return "/explore";
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") ?? "/explore";
    return next.startsWith("/") ? next : "/explore";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const destination = getNextPath();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        router.push(destination);
        router.refresh();
      } else {
        const cleanName = displayName.trim() || email.trim().split("@")[0] || "Athlete";
        const origin = typeof window !== "undefined" ? window.location.origin : "";

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: cleanName },
            emailRedirectTo: origin ? `${origin}/auth/callback?next=${encodeURIComponent(destination)}` : undefined,
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          if (data.user) {
            await supabase
              .from("profiles")
              .upsert({ id: data.user.id, display_name: cleanName }, { onConflict: "id" });
          }
          router.push(destination);
          router.refresh();
        } else {
          setInfoMsg("Account created! Check your email to confirm, then sign in.");
        }
      }
    } catch {
      setErrorMsg("Unable to reach authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden flex flex-col justify-center px-4 py-12">
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[350px] bg-teal-500/10 blur-[160px] pointer-events-none rounded-full" />

      <div className="relative z-10 mx-auto w-full max-w-md">
        <Link
          href="/explore"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
        </Link>

        <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-zinc-900/85 to-zinc-900/50 p-7 sm:p-8 backdrop-blur-2xl shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-zinc-950 font-black text-sm tracking-tighter shadow-[0_0_25px_rgba(16,185,129,0.35)]">
              PM
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
                PLAYMATE <Zap className="h-4 w-4 text-emerald-400 fill-emerald-400" />
              </h1>
              <p className="text-xs text-zinc-400">
                {mode === "signin"
                  ? "Sign in to access your profile, stats & reviews"
                  : "Create your athlete profile & track match stats"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-zinc-950/80 p-1.5 border border-white/[0.06] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "signin"
                  ? "bg-emerald-500 text-zinc-950 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "signup"
                  ? "bg-emerald-500 text-zinc-950 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <label htmlFor="displayName" className="block text-xs font-semibold text-zinc-300">
                  Player Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <Input
                    id="displayName"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Tabish"
                    className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 pl-10 text-xs text-white placeholder:text-zinc-500 focus-visible:border-emerald-500/50 focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-zinc-300">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 pl-10 text-xs text-white placeholder:text-zinc-500 focus-visible:border-emerald-500/50 focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-zinc-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 pl-10 text-xs text-white placeholder:text-zinc-500 focus-visible:border-emerald-500/50 focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                {infoMsg}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-xs font-extrabold text-zinc-950 shadow-[0_0_25px_rgba(16,185,129,0.3)] hover:shadow-[0_0_35px_rgba(16,185,129,0.5)] disabled:opacity-60"
            >
              {submitting
                ? mode === "signin"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}