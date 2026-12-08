"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin, PlusCircle, Swords, User, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SPORTS_CATALOG } from "@/lib/constants/sports";

interface ActivityItem {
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
  is_tournament?: boolean | null;
  team_a_name?: string | null;
  team_b_name?: string | null;
  team_a_score?: number | null;
  team_b_score?: number | null;
}

function getEventPhase(startsAt: string): "ongoing" | "upcoming" {
  const startMs = new Date(startsAt).getTime();
  if (Number.isNaN(startMs)) return "upcoming";
  const nowMs = Date.now();
  const threeHoursMs = 3 * 60 * 60 * 1000;
  if (startMs <= nowMs && nowMs - startMs <= threeHoursMs) {
    return "ongoing";
  }
  return startMs > nowMs ? "upcoming" : "ongoing";
}

function ExploreContent() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<"all" | "upcoming" | "ongoing">("all");
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadExplore() {
      try {
        const supabase = createClient();
        const [{ data: authData }, { data: listData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase.from("activities").select("*").order("starts_at", { ascending: true }),
        ]);

        if (!active) return;
        setIsLoggedIn(Boolean(authData?.user));
        setActivities((listData ?? []) as ActivityItem[]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExplore();
    return () => {
      active = false;
    };
  }, []);

  const filtered = activities.filter((item) => {
    const matchesSport = selectedSport === "all" || item.sport_id === selectedSport;
    const matchesPhase = phaseFilter === "all" || getEventPhase(item.starts_at) === phaseFilter;
    return matchesSport && matchesPhase;
  });

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-zinc-900/70 p-5 backdrop-blur-2xl">
          <div>
            <h1 className="text-xl font-extrabold text-white">PLAYMATE Arena &amp; Events</h1>
            <p className="text-xs text-zinc-400">
              Join matches or tournaments, scale entry/prize by joins, and track team markers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/create"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400"
            >
              <PlusCircle className="h-4 w-4" /> Create
            </Link>
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-zinc-800/80 px-4 text-xs font-bold text-white hover:bg-zinc-800"
            >
              <User className="h-4 w-4 text-emerald-400" /> Profile &amp; Stats
            </Link>
            <Link
              href={isLoggedIn ? "/profile" : "/login?next=/explore"}
              className="inline-flex h-10 items-center rounded-xl border border-white/[0.1] bg-zinc-950/80 px-4 text-xs font-bold text-zinc-200 hover:text-emerald-400"
            >
              {isLoggedIn ? "Account" : "Sign In / Sign Up"}
            </Link>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-zinc-900/70 p-1">
            {(["all", "upcoming", "ongoing"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPhaseFilter(tab)}
                className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize transition-colors ${
                  phaseFilter === tab
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" /> {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSport("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border ${
                selectedSport === "all"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : "bg-zinc-900/70 text-zinc-400 border-white/[0.08]"
              }`}
            >
              All Sports
            </button>
            {SPORTS_CATALOG.map((sport) => (
              <button
                key={sport.id}
                type="button"
                onClick={() => setSelectedSport(sport.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold border ${
                  selectedSport === sport.id
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-zinc-900/70 text-zinc-400 border-white/[0.08]"
                }`}
              >
                {sport.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-white/[0.08] bg-zinc-900/50 p-8 text-center text-xs text-zinc-400">
            Loading matches and events...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-zinc-900/50 p-8 text-center text-xs text-zinc-400">
            No matches or events match the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((item) => {
              const sport = SPORTS_CATALOG.find((s) => s.id === item.sport_id);
              const unit = item.price_per_person > 0 ? item.price_per_person : 1000;
              const spotsLeft = Math.max(0, item.total_players - item.confirmed_players);
              const phase = getEventPhase(item.starts_at);
              const tournamentFlag = Boolean(item.is_tournament) || item.activity_type === "tournament";

              return (
                <Link
                  key={item.id}
                  href={`/activities/${item.id}`}
                  className="group rounded-3xl border border-white/[0.08] bg-zinc-900/65 p-5 backdrop-blur-xl hover:border-emerald-500/40 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-zinc-950"
                          style={{ backgroundColor: sport?.color ?? "#10B981" }}
                        >
                          {sport?.name ?? item.sport_id}
                        </span>
                        {tournamentFlag && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                            <Swords className="h-3 w-3" /> Tournament
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          phase === "ongoing"
                            ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                            : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {phase}
                      </span>
                    </div>

                    <h2 className="text-base font-extrabold text-white group-hover:text-emerald-300 transition-colors">
                      {item.title}
                    </h2>

                    <div className="text-xs text-zinc-400 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                        {item.venue_name || item.area}, {item.city}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-sky-400" />
                        {new Date(item.starts_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-white/[0.06] pt-3 flex items-center justify-between text-xs">
                    <span className="text-zinc-300 font-semibold">
                      1x: <strong className="text-white">{unit.toLocaleString()}</strong> · 2x:{" "}
                      <strong className="text-emerald-400">{(unit * 2).toLocaleString()}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-400 font-semibold">
                      <Users className="h-3.5 w-3.5 text-emerald-400" /> {spotsLeft} left
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060608] text-zinc-400 flex items-center justify-center text-xs font-semibold">
          Loading explore...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}