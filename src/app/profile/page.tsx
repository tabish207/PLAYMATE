"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, LogOut, MessageSquare, Save, Star, Trophy, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { INITIAL_CITIES, SPORTS_CATALOG } from "@/lib/constants/sports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ProfileRow {
  id: string;
  display_name: string | null;
  city: string | null;
  rating: number;
  total_reviews: number;
  matches_played: number;
}

interface SportStatRow {
  sport_id: string;
  matches_played: number;
  score_points: number;
  sport_rating: number;
}

interface ReviewRow {
  id: string;
  sport_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("islamabad");
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [sportStats, setSportStats] = useState<Record<string, SportStatRow>>({});
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  useEffect(() => {
    let active = true;

    async function loadProfileData() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          router.replace("/login?next=/profile");
          return;
        }

        setUserId(user.id);
        setUserEmail(user.email ?? null);

        const fallbackName =
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "Athlete";

        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id, display_name, city, rating, total_reviews, matches_played")
          .eq("id", user.id)
          .maybeSingle();

        let activeProfile = existingProfile;

        if (!activeProfile) {
          const { data: inserted } = await supabase
            .from("profiles")
            .upsert({ id: user.id, display_name: fallbackName, city: "islamabad" }, { onConflict: "id" })
            .select("id, display_name, city, rating, total_reviews, matches_played")
            .single();
          activeProfile = inserted;
        }

        if (active && activeProfile) {
          setProfile(activeProfile);
          setDisplayName(activeProfile.display_name ?? fallbackName);
          setCity(activeProfile.city ?? "islamabad");
        }

        const [{ data: statsRows }, { data: reviewRows }] = await Promise.all([
          supabase
            .from("sport_stats")
            .select("sport_id, matches_played, score_points, sport_rating")
            .eq("user_id", user.id),
          supabase
            .from("match_reviews")
            .select("id, sport_id, rating, comment, created_at")
            .eq("target_user_id", user.id)
            .order("created_at", { ascending: false }),
        ]);

        if (!active) return;

        const map: Record<string, SportStatRow> = {};
        (statsRows ?? []).forEach((row) => {
          map[row.sport_id] = row;
        });
        setSportStats(map);
        setReviews(reviewRows ?? []);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfileData();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setSaveMessage(null);

    try {
      const supabase = createClient();
      const cleanName = displayName.trim() || "Athlete";
      const { data, error } = await supabase
        .from("profiles")
        .update({
          display_name: cleanName,
          city,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select("id, display_name, city, rating, total_reviews, matches_played")
        .single();

      if (error) {
        setSaveMessage(error.message);
      } else if (data) {
        setProfile(data);
        setSaveMessage("Profile updated.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/explore");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060608] text-zinc-400 flex items-center justify-center text-xs font-semibold">
        Loading athlete profile...
      </div>
    );
  }

  const totalMatches =
    profile?.matches_played ??
    Object.values(sportStats).reduce((acc, s) => acc + (s.matches_played || 0), 0);

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
          </Link>

          <Button
            type="button"
            variant="outline"
            onClick={handleSignOut}
            className="h-10 rounded-xl border-white/[0.1] bg-zinc-900/80 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5 text-red-400" /> Sign Out
          </Button>
        </div>

        {/* Athlete Header & Stats */}
        <section className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-zinc-900/85 to-zinc-900/50 p-6 sm:p-8 backdrop-blur-2xl">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-zinc-950 font-black text-lg shadow-[0_0_25px_rgba(16,185,129,0.35)]">
                {(displayName || userEmail || "P").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
                  {displayName || "Athlete"} <Zap className="h-4 w-4 text-emerald-400 fill-emerald-400" />
                </h1>
                <p className="text-xs text-zinc-400">{userEmail}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-white/[0.07] bg-zinc-950/70 px-4 py-3">
                <div className="flex items-center justify-center gap-1 text-emerald-400 font-extrabold text-base">
                  <Star className="h-4 w-4 fill-emerald-400" />
                  {Number(profile?.rating ?? 5).toFixed(2)}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">Rating</p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-zinc-950/70 px-4 py-3">
                <div className="flex items-center justify-center gap-1 text-white font-extrabold text-base">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  {totalMatches}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">Matches</p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-zinc-950/70 px-4 py-3">
                <div className="flex items-center justify-center gap-1 text-sky-400 font-extrabold text-base">
                  <Award className="h-4 w-4" />
                  {profile?.total_reviews ?? reviews.length}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">Reviews</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-6 border-t border-white/[0.06] pt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <div className="space-y-1.5">
              <label htmlFor="profileName" className="block text-xs font-semibold text-zinc-300">
                Display Name
              </label>
              <Input
                id="profileName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 text-xs text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profileCity" className="block text-xs font-semibold text-zinc-300">
                City
              </label>
              <select
                id="profileCity"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-zinc-950/70 px-3 text-xs font-semibold text-zinc-200"
              >
                {INITIAL_CITIES.map((c) => (
                  <option key={c.id} value={c.id} className="bg-zinc-900">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                disabled={saving}
                className="h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-extrabold text-zinc-950 px-5"
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Profile"}
              </Button>
              {saveMessage && <span className="text-xs text-emerald-400 font-medium">{saveMessage}</span>}
            </div>
          </form>
        </section>

        {/* Per-Sport Matches & Score Breakdown */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-300">
            Matches &amp; Scores by Sport
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SPORTS_CATALOG.map((sport) => {
              const stat = sportStats[sport.id];
              return (
                <div
                  key={sport.id}
                  className="rounded-2xl border border-white/[0.08] bg-zinc-900/60 p-5 backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-extrabold text-zinc-950"
                      style={{ backgroundColor: sport.color }}
                    >
                      {sport.name}
                    </span>
                    <span className="text-xs font-bold text-emerald-400">
                      ★ {Number(stat?.sport_rating ?? 5).toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-zinc-950/70 p-3 border border-white/[0.05]">
                      <p className="text-zinc-400 text-[11px]">Matches Played</p>
                      <p className="text-base font-extrabold text-white mt-0.5">{stat?.matches_played ?? 0}</p>
                    </div>
                    <div className="rounded-xl bg-zinc-950/70 p-3 border border-white/[0.05]">
                      <p className="text-zinc-400 text-[11px]">Score / Points</p>
                      <p className="text-base font-extrabold text-emerald-400 mt-0.5">{stat?.score_points ?? 0}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Received Reviews */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-400" /> Player Reviews Received
          </h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-6 text-xs text-zinc-400">
              No match reviews yet. Open any match on Explore to log your score and exchange reviews with other players.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/[0.08] bg-zinc-900/60 p-4 backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white uppercase">{rev.sport_id}</span>
                    <span className="font-extrabold text-emerald-400">★ {rev.rating} / 5</span>
                  </div>
                  {rev.comment && <p className="mt-2 text-xs text-zinc-300">{rev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}