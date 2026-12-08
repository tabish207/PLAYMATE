"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Filter,
  LogIn,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  Star,
  User,
  Users,
  Zap,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { INITIAL_CITIES, SPORTS_CATALOG } from "@/lib/constants/sports";
import { ActivityMap } from "@/components/ui/map/ActivityMap";

interface ActivityRow {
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
  pricing_mode: string;
  skill_level: string;
  status?: string | null;
}

interface SessionSummary {
  userId: string;
  label: string;
  rating: number;
}

export default function ExplorePage() {
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<SessionSummary | null>(null);
  const [selectedSport, setSelectedSport] = useState<string>("all");
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    async function syncUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (!user) {
        setSessionUser(null);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, rating")
        .eq("id", user.id)
        .maybeSingle();

      if (!isMounted) return;

      setSessionUser({
        userId: user.id,
        label: profile?.display_name || user.email?.split("@")[0] || "Profile",
        rating: Number(profile?.rating ?? 5),
      });
    }

    async function fetchActivities() {
      try {
        const { data, error } = await supabase
          .from("activities")
          .select("*")
          .eq("status", "open")
          .order("starts_at", { ascending: true });

        if (!isMounted) return;

        if (error) {
          setFetchError(error.message);
          setActivities([]);
        } else {
          setFetchError(null);
          setActivities(data ?? []);
        }
      } catch (err) {
        if (isMounted) {
          setFetchError(err instanceof Error ? err.message : "Failed to load activities");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    syncUser();
    fetchActivities();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncUser();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      const matchesSport = selectedSport === "all" || item.sport_id === selectedSport;
      const normalizedCity = (item.city ?? "").trim().toLowerCase();
      const matchesCity = selectedCity === "all" || normalizedCity === selectedCity.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (item.title ?? "").toLowerCase().includes(q) ||
        (item.area ?? "").toLowerCase().includes(q) ||
        Boolean(item.venue_name && item.venue_name.toLowerCase().includes(q));
      return matchesSport && matchesCity && matchesQuery;
    });
  }, [activities, selectedSport, selectedCity, searchQuery]);

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[600px] h-[350px] bg-emerald-500/10 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[400px] bg-teal-500/10 blur-[160px] pointer-events-none rounded-full" />

      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060608]/75 backdrop-blur-2xl">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-zinc-950 font-black text-sm tracking-tighter shadow-[0_0_30px_rgba(16,185,129,0.4)] border border-emerald-300/30">
                  PM
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
                      PLAYMATE <Zap className="h-4 w-4 text-emerald-400 fill-emerald-400 animate-pulse" />
                    </h1>
                    <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-emerald-400 uppercase">
                      Islamabad &amp; Rawalpindi
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 font-medium">Next-generation arena booking &amp; match matchmaking</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {sessionUser ? (
                  <Link
                    href="/profile"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-zinc-900/90 px-4 text-xs font-bold text-white transition-all hover:border-emerald-400"
                  >
                    <User className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{sessionUser.label}</span>
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-400">
                      <Star className="h-2.5 w-2.5 fill-emerald-400" />
                      {sessionUser.rating.toFixed(1)}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-zinc-900/90 px-4 text-xs font-bold text-zinc-200 transition-all hover:border-emerald-500/40 hover:text-white"
                  >
                    <LogIn className="h-3.5 w-3.5 text-emerald-400" /> Sign In
                  </Link>
                )}

                <Link
                  href="/create"
                  className="group relative inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-5 text-xs font-extrabold text-zinc-950 shadow-[0_0_25px_rgba(16,185,129,0.3)] transition-all duration-300 hover:shadow-[0_0_35px_rgba(16,185,129,0.5)] hover:scale-[1.02] active:scale-95"
                >
                  <Plus className="h-4 w-4 stroke-[3] transition-transform group-hover:rotate-90 duration-300" /> Organize Match
                </Link>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMobileView(mobileView === "list" ? "map" : "list")}
                  className="h-11 rounded-xl border-white/[0.1] bg-zinc-900/80 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 md:hidden backdrop-blur-md"
                >
                  <MapIcon className="mr-1.5 h-4 w-4 text-emerald-400" />
                  {mobileView === "list" ? "Map View" : "List View"}
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 group">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-400 transition-colors group-focus-within:text-emerald-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by area (F-7, Bahria Town, DHA), venue, or match title..."
                  className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/80 pl-11 text-xs font-medium text-white placeholder:text-zinc-500 focus-visible:border-emerald-500/50 focus-visible:bg-zinc-900 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all backdrop-blur-xl shadow-inner"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  aria-label="Select city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="h-12 rounded-2xl border border-white/[0.08] bg-zinc-900/80 px-4 text-xs font-semibold text-zinc-200 focus:border-emerald-500/50 focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer backdrop-blur-xl"
                >
                  <option value="all">All Cities</option>
                  {INITIAL_CITIES.map((city) => (
                    <option key={city.id} value={city.id} className="bg-zinc-900">
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="flex items-center gap-1.5 pr-1 text-[11px] font-bold tracking-wider uppercase text-zinc-400 shrink-0">
                <Filter className="h-3.5 w-3.5 text-emerald-400" /> Sport:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSport("all")}
                className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  selectedSport === "all"
                    ? "bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_20px_rgba(16,185,129,0.35)] scale-105"
                    : "bg-zinc-900/80 text-zinc-400 hover:bg-zinc-800 hover:text-white border border-white/[0.06]"
                }`}
              >
                All Sports
              </button>
              {SPORTS_CATALOG.map((sport) => {
                const active = selectedSport === sport.id;
                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => setSelectedSport(sport.id)}
                    className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 border ${
                      active
                        ? "text-white font-bold shadow-[0_0_20px_rgba(16,185,129,0.25)] scale-105"
                        : "border-white/[0.06] bg-zinc-900/80 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                    }`}
                    style={active ? { backgroundColor: sport.color + "30", borderColor: sport.color } : undefined}
                  >
                    {sport.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`${mobileView === "map" ? "hidden md:block" : "block"} space-y-5 lg:col-span-7`}>
            {loading ? (
              <div className="rounded-3xl border border-white/[0.08] bg-zinc-900/40 p-16 text-center text-xs font-semibold text-zinc-500 backdrop-blur-xl animate-pulse">
                Syncing live arenas across Islamabad &amp; Rawalpindi...
              </div>
            ) : fetchError ? (
              <div className="rounded-3xl border border-red-500/20 bg-zinc-900/40 p-10 text-center backdrop-blur-xl">
                <h3 className="text-sm font-bold text-red-300">Unable to load matches</h3>
                <p className="mt-1.5 text-xs text-zinc-400">{fetchError}</p>
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="rounded-3xl border border-white/[0.08] bg-zinc-900/40 p-12 text-center backdrop-blur-xl">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800/80 text-3xl mb-4 shadow-inner border border-white/5">
                  ⚽
                </div>
                <h3 className="text-base font-bold text-white">No active matches found</h3>
                <p className="mt-1.5 text-xs text-zinc-400 max-w-xs mx-auto">
                  Be the first athlete to organize a match in this zone and get players on the pitch!
                </p>
                <Link
                  href="/create"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-emerald-500 px-6 text-xs font-bold text-zinc-950 transition-all hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                >
                  Create a Match Now
                </Link>
              </div>
            ) : (
              filteredActivities.map((activity, index) => {
                const sport = SPORTS_CATALOG.find((s) => s.id === activity.sport_id);
                const spotsLeft = Math.max(0, activity.total_players - activity.confirmed_players);
                const dateObj = new Date(activity.starts_at);
                const timeLabel = dateObj.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <article
                    key={activity.id}
                    className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-zinc-900/80 to-zinc-900/40 p-6 backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-[0_12px_40px_rgba(16,185,129,0.15)] animate-in fade-in slide-in-from-bottom-4"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="rounded-full px-3 py-1 text-[11px] font-extrabold text-zinc-950 shadow-sm"
                          style={{ backgroundColor: sport?.color ?? "#10B981" }}
                        >
                          {sport?.name ?? activity.sport_id}
                        </span>
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-zinc-800/80 border border-white/5 text-[10px] font-semibold text-zinc-300 px-3 py-1"
                        >
                          {activity.activity_type.replace(/_/g, " ")}
                        </Badge>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-bold text-zinc-100">
                          {activity.price_per_person === 0 ? (
                            <span className="text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-[11px]">
                              Free Match
                            </span>
                          ) : (
                            <>
                              Rs. {activity.price_per_person.toLocaleString()}{" "}
                              <span className="text-[10px] font-medium text-zinc-400">/ person</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 text-lg font-bold tracking-tight text-white group-hover:text-emerald-400 transition-colors">
                      {activity.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400 font-medium">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-emerald-400 shrink-0" />
                        <strong className="text-zinc-200 font-semibold">{activity.venue_name || "Location TBA"}</strong>
                        <span className="text-zinc-500">
                          ({activity.area}, {activity.city})
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-sky-400 shrink-0" />
                        {timeLabel}
                      </span>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
                      <div className="flex items-center gap-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl shadow-inner">
                          <Users className="h-3.5 w-3.5" />
                          {spotsLeft} of {activity.total_players} spots left
                        </span>
                        {activity.pricing_mode === "negotiable" && (
                          <span className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 text-[10px] font-bold text-amber-400">
                            Negotiable
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/activities/${activity.id}`}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-800/90 hover:bg-emerald-500 hover:text-zinc-950 px-5 text-xs font-bold text-white transition-all duration-200 border border-white/[0.08] hover:border-emerald-400 active:scale-95 shadow-lg"
                      >
                        View &amp; Join <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <div className={`${mobileView === "list" ? "hidden md:flex" : "flex"} h-[480px] lg:h-[calc(100vh-200px)] lg:sticky lg:top-28 lg:col-span-5 overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-900/40 backdrop-blur-2xl shadow-2xl`}>
            <ActivityMap
              activities={filteredActivities.map((a) => ({
                id: a.id,
                title: a.title,
                sportId: a.sport_id,
                lat: 33.6844,
                lng: 73.0479,
                area: a.area,
                venueName: a.venue_name,
                pricePkr: a.price_per_person,
              }))}
            />
          </div>
        </div>
      </main>
    </div>
  );
}