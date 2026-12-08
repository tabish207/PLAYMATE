"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, MapPin, Sparkles, Globe, Clock, Users, DollarSign, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { INITIAL_CITIES, SPORTS_CATALOG } from "@/lib/constants/sports";
import { MapboxAutocomplete } from "@/components/MapboxAutocomplete";

type ActivityType = "venue_based" | "existing_needs_players" | "open_matchmaking" | "tournament";
type PricingMode = "free" | "fixed" | "negotiable";

const ACTIVITY_TYPES: { id: ActivityType; title: string; subtitle: string }[] = [
  {
    id: "venue_based",
    title: "Venue-Based Game",
    subtitle: "You already booked or arranged a court/turf and want players to join and split costs.",
  },
  {
    id: "existing_needs_players",
    title: "Existing Game Needs Players",
    subtitle: "Your squad has a game set up, and you need a few extra players or specific positions.",
  },
  {
    id: "open_matchmaking",
    title: "Open Matchmaking",
    subtitle: "You want to play and gather interested players first, then pick the venue together.",
  },
];

export default function CreateActivityPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [sportId, setSportId] = useState("padel");
  const [activityType, setActivityType] = useState<ActivityType>("venue_based");
  const [isTournament, setIsTournament] = useState(false);
  const [teamAName, setTeamAName] = useState("Team 1");
  const [teamBName, setTeamBName] = useState("Team 2");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState("Intermediate");
  const [requiredPositions, setRequiredPositions] = useState("");
  const [city, setCity] = useState("worldwide");
  const [area, setArea] = useState("");
  const [venueName, setVenueName] = useState("");
  const [lat, setLat] = useState<number>(33.6844); // Default coords, updated by Mapbox search
  const [lng, setLng] = useState<number>(73.0479);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("20:00");
  const [totalPlayers, setTotalPlayers] = useState(4);
  const [confirmedPlayers, setConfirmedPlayers] = useState(1);
  const [pricingMode, setPricingMode] = useState<PricingMode>("fixed");
  const [pricePerPerson, setPricePerPerson] = useState(1000);

  const selectedSport = SPORTS_CATALOG.find((s) => s.id === sportId);

  function handleSelectSport(id: string) {
    setSportId(id);
    const found = SPORTS_CATALOG.find((s) => s.id === id);
    if (found) setTotalPlayers(found.defaultPlayers);
  }

  const handleLocationSelect = (selectedPlaceName: string, latitude: number, longitude: number) => {
    setVenueName(selectedPlaceName);
    setLat(latitude);
    setLng(longitude);
    
    // Extract a clean area or city text roughly if possible
    const parts = selectedPlaceName.split(",");
    if (parts.length > 0) {
      setArea(parts[0].trim());
      if (parts.length > 1) {
        setCity(parts[parts.length - 2]?.trim().toLowerCase() || "worldwide");
      }
    }
  };

  async function handlePublish() {
    setErrorMsg(null);
    if (!title.trim() || !venueName.trim() || !date || !time) {
      setErrorMsg("Please fill in the title, select a venue via map search, date, and start time.");
      return;
    }
    if (confirmedPlayers >= totalPlayers) {
      setErrorMsg("Confirmed players must be less than total players so at least 1 spot is open.");
      return;
    }

    setSubmitting(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const startsAt = new Date(`${date}T${time}:00`).toISOString();
    const finalPrice = pricingMode === "free" ? 0 : Number(pricePerPerson);
    const tournament = isTournament || activityType === "tournament";

    const { data: created, error } = await supabase
      .from("activities")
      .insert({
        organizer_id: user.id,
        sport_id: sportId,
        activity_type: tournament ? "tournament" : activityType,
        is_tournament: tournament,
        team_a_name: tournament ? teamAName.trim() || "Team 1" : null,
        team_b_name: tournament ? teamBName.trim() || "Team 2" : null,
        team_a_score: 0,
        team_b_score: 0,
        title: title.trim(),
        description: description.trim() || null,
        city,
        area: area.trim() || "Global Arena",
        venue_name: venueName.trim(),
        latitude: lat,
        longitude: lng,
        starts_at: startsAt,
        total_players: Number(totalPlayers),
        confirmed_players: Number(confirmedPlayers),
        price_per_person: finalPrice,
        pricing_mode: pricingMode,
        skill_level: skillLevel,
        required_positions: requiredPositions.trim() || null,
        status: "open",
      })
      .select("id")
      .single();

    if (error || !created) {
      setErrorMsg(error?.message ?? "Failed to publish activity.");
      setSubmitting(false);
      return;
    }

    // Add organizer to activity_participants
    await supabase.from("activity_participants").insert({
      activity_id: created.id,
      user_id: user.id,
      role: "organizer",
      agreed_price: 0,
    });

    router.push(`/activities/${created.id}`);
  }

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 relative overflow-hidden py-10 px-4 sm:px-6">
      
      {/* Background Ambient Glow VFX */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[300px] bg-emerald-500/10 blur-[150px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 left-10 w-[400px] h-[300px] bg-teal-500/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="mx-auto max-w-3xl relative z-10">
        
        {/* Step Progress Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold tracking-widest uppercase text-emerald-400 flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5" /> PLANNER STUDIO
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">Create a Global Match</h1>
          </div>
          <span className="rounded-full bg-zinc-900/80 border border-white/[0.08] px-3.5 py-1.5 text-xs font-extrabold text-zinc-300 backdrop-blur-xl">
            Step {step} of 4
          </span>
        </div>

        <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-zinc-900/90 to-zinc-900/40 p-6 shadow-2xl backdrop-blur-2xl sm:p-8">
          
          {/* STEP 1: SPORT & ACTIVITY TYPE */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <Label className="text-xs font-extrabold uppercase text-zinc-300">1. Select Sport</Label>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {SPORTS_CATALOG.map((sport) => {
                    const active = sport.id === sportId;
                    return (
                      <button
                        key={sport.id}
                        type="button"
                        onClick={() => handleSelectSport(sport.id)}
                        className={`rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                          active 
                            ? "border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
                            : "border-white/[0.08] bg-zinc-900/60 hover:border-white/20"
                        }`}
                      >
                        <span
                          className="inline-block h-3 w-3 rounded-full shadow-sm"
                          style={{ backgroundColor: sport.color }}
                        />
                        <p className="mt-2 text-sm font-extrabold text-white">{sport.name}</p>
                        <p className="text-[11px] text-zinc-400">{sport.defaultPlayers} players</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-zinc-900/70 p-4 text-sm text-zinc-200">
                <input type="checkbox" checked={isTournament} onChange={(e) => setIsTournament(e.target.checked)} className="accent-emerald-500" />
                Create as a tournament with team score marking
              </label>
              {isTournament && <div className="grid grid-cols-2 gap-3">
                <Input value={teamAName} onChange={(e) => setTeamAName(e.target.value)} aria-label="Team 1 name" placeholder="Team 1" />
                <Input value={teamBName} onChange={(e) => setTeamBName(e.target.value)} aria-label="Team 2 name" placeholder="Team 2" />
              </div>}

              <div>
                <Label className="text-xs font-extrabold uppercase text-zinc-300">2. Select Activity Type</Label>
                <div className="mt-3 space-y-3">
                  {ACTIVITY_TYPES.map((t) => {
                    const active = activityType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActivityType(t.id)}
                        className={`w-full rounded-2xl border p-4 text-left transition-all duration-200 ${
                          active 
                            ? "border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
                            : "border-white/[0.08] bg-zinc-900/60 hover:border-white/20"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-white">{t.title}</p>
                        <p className="mt-1 text-xs text-zinc-400">{t.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: DETAILS & GLOBAL LOCATION MAP SEARCH */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-xs font-bold uppercase text-zinc-300">Activity Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. Weekend ${selectedSport?.name ?? "Padel"} Clash`}
                  className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500/50"
                />
              </div>

              {/* Global Mapbox Autocomplete Venue Search */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-zinc-300 flex items-center justify-between">
                  <span>Venue &amp; Location (Global Map Search)</span>
                  <span className="text-[10px] text-emerald-400 font-normal flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Worldwide
                  </span>
                </Label>
                <MapboxAutocomplete onSelectLocation={handleLocationSelect} defaultValue={venueName} />
                <p className="text-[10px] text-zinc-500">
                  Type any stadium, park, club, or arena worldwide to automatically lock coordinates.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="city" className="text-xs font-bold uppercase text-zinc-300">City / Region</Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. London, Dubai, Islamabad"
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="area" className="text-xs font-bold uppercase text-zinc-300">Sector / Area</Label>
                  <Input
                    id="area"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. F-7, Downtown, Marina"
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="skill" className="text-xs font-bold uppercase text-zinc-300">Skill Level</Label>
                  <select
                    id="skill"
                    value={skillLevel}
                    onChange={(e) => setSkillLevel(e.target.value)}
                    className="h-12 w-full rounded-2xl border border-white/[0.08] bg-zinc-900/90 px-3 text-xs font-semibold text-zinc-200 focus:border-emerald-500/50 focus:outline-none cursor-pointer"
                  >
                    <option value="All Levels" className="bg-zinc-900">All Levels</option>
                    <option value="Beginner" className="bg-zinc-900">Beginner</option>
                    <option value="Intermediate" className="bg-zinc-900">Intermediate</option>
                    <option value="Advanced" className="bg-zinc-900">Advanced</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="positions" className="text-xs font-bold uppercase text-zinc-300">Missing Positions (Optional)</Label>
                  <Input
                    id="positions"
                    value={requiredPositions}
                    onChange={(e) => setRequiredPositions(e.target.value)}
                    placeholder="e.g. 1 Goalkeeper, 2 Strikers"
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="desc" className="text-xs font-bold uppercase text-zinc-300">Match Notes &amp; Equipment</Label>
                <textarea
                  id="desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mention court surface, spare rackets/balls, or arrival instructions..."
                  className="w-full rounded-2xl border border-white/[0.08] bg-zinc-900/90 p-3 text-xs text-white placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 3: SCHEDULE, CAPACITY & PRICING */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="date" className="text-xs font-bold uppercase text-zinc-300">Match Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white focus-visible:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="time" className="text-xs font-bold uppercase text-zinc-300">Start Time</Label>
                  <Input
                    id="time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white focus-visible:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="totalPlayers" className="text-xs font-bold uppercase text-zinc-300">Total Players Needed</Label>
                  <Input
                    id="totalPlayers"
                    type="number"
                    min={2}
                    max={50}
                    value={totalPlayers}
                    onChange={(e) => setTotalPlayers(Number(e.target.value))}
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white focus-visible:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmedPlayers" className="text-xs font-bold uppercase text-zinc-300">Already Confirmed (incl. you)</Label>
                  <Input
                    id="confirmedPlayers"
                    type="number"
                    min={1}
                    max={49}
                    value={confirmedPlayers}
                    onChange={(e) => setConfirmedPlayers(Number(e.target.value))}
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white focus-visible:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-zinc-300">Pricing Mode (Per Person)</Label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(["free", "fixed", "negotiable"] as PricingMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPricingMode(mode)}
                      className={`rounded-xl border py-3 text-xs font-extrabold capitalize transition-all duration-200 ${
                        pricingMode === mode
                          ? "border-emerald-500 bg-emerald-500 text-zinc-950 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                          : "border-white/[0.08] bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {pricingMode !== "free" && (
                <div className="space-y-1.5">
                  <Label htmlFor="price" className="text-xs font-bold uppercase text-zinc-300">
                    {pricingMode === "negotiable" ? "Asking Price Per Person" : "Fixed Price Per Person"}
                  </Label>
                  <Input
                    id="price"
                    type="number"
                    min={0}
                    step={50}
                    value={pricePerPerson}
                    onChange={(e) => setPricePerPerson(Number(e.target.value))}
                    className="h-12 rounded-2xl border-white/[0.08] bg-zinc-900/90 text-white focus-visible:border-emerald-500/50"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 4: PREVIEW & PUBLISH */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/80 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-extrabold text-zinc-950 shadow-sm"
                    style={{ backgroundColor: selectedSport?.color ?? "#10B981" }}
                  >
                    {selectedSport?.name}
                  </span>
                  <span className="text-xs font-bold uppercase text-emerald-400">
                    {ACTIVITY_TYPES.find((a) => a.id === activityType)?.title}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold text-white">{title || "Untitled Match"}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  {venueName || "Venue not selected"} • {area}, {city.toUpperCase()}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/60 p-3 text-center text-xs border border-white/[0.04]">
                  <div>
                    <p className="text-zinc-500">When</p>
                    <p className="mt-0.5 font-extrabold text-zinc-200">{date || "TBD"} {time}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Open Spots</p>
                    <p className="mt-0.5 font-extrabold text-emerald-400">
                      {Math.max(0, totalPlayers - confirmedPlayers)} of {totalPlayers}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Fee / Player</p>
                    <p className="mt-0.5 font-extrabold text-zinc-200">
                      {pricingMode === "free" ? "Free" : `${pricePerPerson} (${pricingMode})`}
                    </p>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-400">
                  {errorMsg}
                </div>
              )}
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-white/[0.08] pt-5">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="rounded-xl border-white/[0.08] bg-zinc-900 text-zinc-200 font-bold hover:bg-zinc-800"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <Button
                type="button"
                onClick={() => setStep(step + 1)}
                className="rounded-xl bg-emerald-500 px-6 font-bold text-zinc-950 hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
              >
                Next <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={submitting}
                onClick={handlePublish}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-7 font-extrabold text-zinc-950 hover:scale-[1.02] shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95 transition-all"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="mr-1.5 h-4 w-4" /> Publish Match Worldwide 🚀
                  </>
                )}
              </Button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
