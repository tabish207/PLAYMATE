"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, Mail, Trophy, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/explore";
  const initialSignup = searchParams.get("mode") === "signup";

  const [isSignUp, setIsSignUp] = useState(initialSignup);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const supabase = createClient();

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim() || email.trim().split("@")[0],
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
              nextPath
            )}`,
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setInfoMsg("Account created! Check your inbox to confirm your email, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        router.push(nextPath);
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 flex flex-col justify-center px-4 py-10 relative overflow-hidden">
      <div className="absolute top-0 left-1/3 w-[520px] h-[320px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />

      <div className="relative z-10 mx-auto w-full max-w-md space-y-6">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
        </Link>

        <div className="rounded-3xl border border-white/[0.08] bg-zinc-900/75 p-6 sm:p-8 backdrop-blur-2xl space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-white">
                {isSignUp ? "Create PLAYMATE Account" : "Sign In to PLAYMATE"}
              </h1>
              <p className="text-xs text-zinc-400">
                Track stats, scale entry/prize joins, and rate teammates
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.08] bg-zinc-950/70 p-1">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2 text-xs font-extrabold transition-colors ${
                !isSignUp ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2 text-xs font-extrabold transition-colors ${
                isSignUp ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-emerald-400" /> Athlete Display Name
                </label>
                <Input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name on the leaderboard"
                  className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/80 text-xs text-white"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-emerald-400" /> Email
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="athlete@example.com"
                className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/80 text-xs text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-emerald-400" /> Password
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/80 text-xs text-white"
              />
            </div>

            {errorMsg && <p className="text-xs font-semibold text-red-400">{errorMsg}</p>}
            {infoMsg && <p className="text-xs font-semibold text-emerald-400">{infoMsg}</p>}

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-extrabold text-zinc-950"
            >
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060608] text-zinc-400 flex items-center justify-center text-xs font-semibold">
          Loading...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}