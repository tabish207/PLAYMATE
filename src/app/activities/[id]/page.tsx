"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Star,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SPORTS_CATALOG } from "@/lib/constants/sports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ActivityDetail {
  id: string;
  sport_id: string;
  activity_type: string;
  title: string;
  city: string;
  area: string;
  venue_name: string | null;
  starts_at: string;
  total_players: number;
  confirmed_players: number;
  price_per_person: number;
  skill_level: string;
}

interface PlayerProfileOption {
  id: string;
  display_name: string | null;
  rating: number;
}

interface MatchReviewItem {
  id: string;
  reviewer_id: string;
  target_user_id: string;
  sport_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

function ActivityDetailContent() {
  const params = useParams<{ id: string }>();
  const activityId = params?.id;

  const [activity, setActivity] = useState<ActivityDetail | null>(null);
  const [players, setPlayers] = useState<PlayerProfileOption[]>([]);
  const [reviews, setReviews] = useState<MatchReviewItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [joining, setJoining] = useState(false);
  const [joinedNotice, setJoinedNotice] = useState<string | null>(null);
  const [scoreToAdd, setScoreToAdd] = useState("1");
  const [loggingScore, setLoggingScore] = useState(false);
  const [scoreNotice, setScoreNotice] = useState<string | null>(null);

  const [targetUserId, setTargetUserId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!activityId) {
      setLoading(false);
      return;
    }

    let active = true;

    async function loadPage() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;
        setCurrentUserId(user?.id ?? null);

        const [{ data: actData, error: actErr }, { data: profData }, { data: revData }] =
          await Promise.all([
            supabase
              .from("activities")
              .select(
                "id, sport_id, activity_type, title, city, area, venue_name, starts_at, total_players, confirmed_players, price_per_person, skill_level"
              )
              .eq("id", activityId)
              .maybeSingle(),
            supabase.from("profiles").select("id, display_name, rating").order("display_name"),
            supabase
              .from("match_reviews")
              .select("id, reviewer_id, target_user_id, sport_id, rating, comment, created_at")
              .eq("activity_id", activityId)
              .order("created_at", { ascending: false }),
          ]);

        if (!active) return;

        if (actErr || !actData) {
          setErrorMsg(actErr?.message || "Match not found.");
        } else {
          setActivity(actData);
        }

        const otherPlayers = (profData ?? []).filter((p) => p.id !== user?.id);
        setPlayers(otherPlayers);
        if (otherPlayers.length > 0) {
          setTargetUserId((prev) => prev || otherPlayers[0].id);
        }

        setReviews(revData ?? []);
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load match details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPage();
    return () => {
      active = false;
    };
  }, [activityId]);

  async function ensureSportStatRow(userId: string, sportId: string) {
    const supabase = createClient();
    const { data: existing } = await supabase
      .from("sport_stats")
      .select("id, matches_played, score_points, sport_rating")
      .eq("user_id", userId)
      .eq("sport_id", sportId)
      .maybeSingle();

    return existing;
  }

  async function handleJoinMatch() {
    if (!activity || !currentUserId) return;
    if (activity.confirmed_players >= activity.total_players) return;

    setJoining(true);
    setJoinedNotice(null);

    try {
      const supabase = createClient();
      const nextConfirmed = Math.min(activity.total_players, activity.confirmed_players + 1);

      const { data: updatedAct } = await supabase
        .from("activities")
        .update({ confirmed_players: nextConfirmed })
        .eq("id", activity.id)
        .select(
          "id, sport_id, activity_type, title, city, area, venue_name, starts_at, total_players, confirmed_players, price_per_person, skill_level"
        )
        .single();

      if (updatedAct) setActivity(updatedAct);

      const existingStat = await ensureSportStatRow(currentUserId, activity.sport_id);
      const nextSportMatches = (existingStat?.matches_played ?? 0) + 1;

      await supabase.from("sport_stats").upsert(
        {
          user_id: currentUserId,
          sport_id: activity.sport_id,
          matches_played: nextSportMatches,
          score_points: existingStat?.score_points ?? 0,
          sport_rating: existingStat?.sport_rating ?? 5.0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,sport_id" }
      );

      const { data: allStats } = await supabase
        .from("sport_stats")
        .select("matches_played")
        .eq("user_id", currentUserId);

      const totalProfileMatches = (allStats ?? []).reduce(
        (sum, r) => sum + (r.matches_played || 0),
        0
      );
      await supabase
        .from("profiles")
        .update({ matches_played: totalProfileMatches, updated_at: new Date().toISOString() })
        .eq("id", currentUserId);

      setJoinedNotice("Spot reserved and match counted in your profile stats.");
    } finally {
      setJoining(false);
    }
  }

  async function handleLogScore(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activity || !currentUserId) return;
    const points = Number(scoreToAdd);
    if (!Number.isFinite(points) || points < 0) return;

    setLoggingScore(true);
    setScoreNotice(null);

    try {
      const supabase = createClient();
      const existingStat = await ensureSportStatRow(currentUserId, activity.sport_id);
      const nextMatches =
        existingStat?.matches_played && existingStat.matches_played > 0
          ? existingStat.matches_played
          : 1;
      const nextScore = (existingStat?.score_points ?? 0) + Math.floor(points);

      await supabase.from("sport_stats").upsert(
        {
          user_id: currentUserId,
          sport_id: activity.sport_id,
          matches_played: nextMatches,
          score_points: nextScore,
          sport_rating: existingStat?.sport_rating ?? 5.0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,sport_id" }
      );

      const { data: allStats } = await supabase
        .from("sport_stats")
        .select("matches_played")
        .eq("user_id", currentUserId);

      const totalProfileMatches = (allStats ?? []).reduce(
        (sum, r) => sum + (r.matches_played || 0),
        0
      );
      await supabase
        .from("profiles")
        .update({ matches_played: totalProfileMatches, updated_at: new Date().toISOString() })
        .eq("id", currentUserId);

      setScoreNotice(`Added ${Math.floor(points)} score points to ${activity.sport_id}.`);
      setScoreToAdd("1");
    } finally {
      setLoggingScore(false);
    }
  }

  async function handleSubmitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activity || !currentUserId || !targetUserId) return;

    setSubmittingReview(true);
    setReviewNotice(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("match_reviews")
        .insert({
          activity_id: activity.id,
          reviewer_id: currentUserId,
          target_user_id: targetUserId,
          sport_id: activity.sport_id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
        })
        .select("id, reviewer_id, target_user_id, sport_id, rating, comment, created_at")
        .single();

      if (error) {
        setReviewNotice(error.message);
      } else if (data) {
        setReviews((prev) => [data, ...prev]);
        setReviewComment("");
        setReviewNotice("Review submitted! The player's rating has been updated.");
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060608] text-zinc-400 flex items-center justify-center text-xs font-semibold">
        Loading match details...
      </div>
    );
  }

  if (errorMsg || !activity) {
    return (
      <div className="min-h-screen bg-[#060608] text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-bold text-red-300">{errorMsg || "Match not found."}</p>
        <Link href="/explore" className="mt-4 text-xs font-bold text-emerald-400 hover:underline">
          Back to Explore
        </Link>
      </div>
    );
  }

  const sport = SPORTS_CATALOG.find((s) => s.id === activity.sport_id);
  const spotsLeft = Math.max(0, activity.total_players - activity.confirmed_players);
  const dateLabel = new Date(activity.starts_at).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const playerNameById = new Map<string, string>();
  players.forEach((p) => {
    playerNameById.set(p.id, p.display_name || "Athlete");
  });

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />

      <div className="relative z-10 mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
          </Link>

          <Link href="/profile" className="text-xs font-bold text-emerald-400 hover:underline">
            View My Profile &amp; Stats →
          </Link>
        </div>

        <section className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-zinc-900/85 to-zinc-900/50 p-6 sm:p-8 backdrop-blur-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="rounded-full px-3 py-1 text-xs font-extrabold text-zinc-950"
              style={{ backgroundColor: sport?.color ?? "#10B981" }}
            >
              {sport?.name ?? activity.sport_id}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-400">
              <Users className="h-3.5 w-3.5" />
              {spotsLeft} of {activity.total_players} spots left
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-white">{activity.title}</h1>

          <div className="mt-3 flex flex-wrap gap-5 text-xs text-zinc-400 font-medium">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-400" />
              <strong className="text-zinc-200">{activity.venue_name || "Location TBA"}</strong> (
              {activity.area}, {activity.city})
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-sky-400" />
              {dateLabel}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-5">
            {currentUserId ? (
              <Button
                type="button"
                disabled={joining || spotsLeft === 0}
                onClick={handleJoinMatch}
                className="h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-extrabold text-zinc-950 px-6"
              >
                <UserPlus className="mr-1.5 h-4 w-4" />
                {spotsLeft === 0 ? "Match Full" : joining ? "Joining..." : "Join Match"}
              </Button>
            ) : (
              <Link
                href={`/login?next=/activities/${activity.id}`}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-500 px-6 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400"
              >
                Sign In to Join &amp; Review
              </Link>
            )}

            {joinedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> {joinedNotice}
              </span>
            )}
          </div>
        </section>

        {currentUserId && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-white/[0.08] bg-zinc-900/60 p-6 backdrop-blur-xl">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" /> Log My Score ({sport?.name ?? activity.sport_id})
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Record goals, runs, sets, or points scored to update your per-sport stats.
              </p>

              <form onSubmit={handleLogScore} className="mt-4 space-y-3">
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={scoreToAdd}
                  onChange={(e) => setScoreToAdd(e.target.value)}
                  className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 text-xs text-white"
                />
                <Button
                  type="submit"
                  disabled={loggingScore}
                  className="h-10 w-full rounded-xl bg-zinc-800 hover:bg-emerald-500 hover:text-zinc-950 text-xs font-bold text-white"
                >
                  {loggingScore ? "Saving Score..." : "Save Score to Profile"}
                </Button>
                {scoreNotice && <p className="text-xs font-medium text-emerald-400">{scoreNotice}</p>}
              </form>
            </section>

            <section className="rounded-3xl border border-white/[0.08] bg-zinc-900/60 p-6 backdrop-blur-xl">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Star className="h-4 w-4 text-emerald-400 fill-emerald-400" /> Rate &amp; Review a Player
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Your rating updates the player&apos;s profile rating immediately.
              </p>

              {players.length === 0 ? (
                <p className="mt-4 text-xs text-zinc-500">No other registered players available to review yet.</p>
              ) : (
                <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                  <select
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/[0.08] bg-zinc-950/70 px-3 text-xs font-semibold text-zinc-200"
                  >
                    {players.map((p) => (
                      <option key={p.id} value={p.id} className="bg-zinc-900">
                        {p.display_name || "Athlete"} (★ {Number(p.rating).toFixed(2)})
                      </option>
                    ))}
                  </select>

                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="h-11 w-full rounded-xl border border-white/[0.08] bg-zinc-950/70 px-3 text-xs font-semibold text-zinc-200"
                  >
                    <option value={5} className="bg-zinc-900">5 ★ — Outstanding play &amp; sportsmanship</option>
                    <option value={4} className="bg-zinc-900">4 ★ — Strong performance</option>
                    <option value={3} className="bg-zinc-900">3 ★ — Solid match</option>
                    <option value={2} className="bg-zinc-900">2 ★ — Below average</option>
                    <option value={1} className="bg-zinc-900">1 ★ — Poor sportsmanship / no-show</option>
                  </select>

                  <Input
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Optional feedback on how they played..."
                    className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/70 text-xs text-white placeholder:text-zinc-500"
                  />

                  <Button
                    type="submit"
                    disabled={submittingReview}
                    className="h-10 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-extrabold text-zinc-950"
                  >
                    {submittingReview ? "Submitting Review..." : "Submit Review"}
                  </Button>

                  {reviewNotice && <p className="text-xs font-medium text-emerald-400">{reviewNotice}</p>}
                </form>
              )}
            </section>
          </div>
        )}

        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-400" /> Reviews for This Match ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-5 text-xs text-zinc-400">
              No reviews posted for this match yet.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/[0.08] bg-zinc-900/60 p-4 backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">
                      {playerNameById.get(rev.target_user_id) || "Player"}
                    </span>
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

export default function ActivityDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060608] text-zinc-400 flex items-center justify-center text-xs font-semibold">
          Loading match details...
        </div>
      }
    >
      <ActivityDetailContent />
    </Suspense>
  );
}