"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Compass, Loader2, MapPin, ShieldCheck, Trophy, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { INITIAL_CITIES, SPORTS_CATALOG } from "@/lib/constants/sports";

interface ProfileData {
  id: string;
  full_name: string;
  username: string | null;
  city: string;
  bio: string | null;
  active_mode: "joiner" | "planner";
  is_verified: boolean;
  reliability_score: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [city, setCity] = useState("islamabad");
  const [bio, setBio] = useState("");
  const [activeMode, setActiveMode] = useState<"joiner" | "planner">("joiner");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data && !error) {
        setProfile(data);
        setFullName(data.full_name || "");
        setUsername(data.username || "");
        setCity(data.city || "islamabad");
        setBio(data.bio || "");
        setActiveMode(data.active_mode || "joiner");
      }
      setLoading(false);
    }

    loadProfile();
  }, [supabase, router]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSuccessMsg(null);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        username: username || null,
        city,
        bio: bio || null,
        active_mode: activeMode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id);

    if (!error) {
      setSuccessMsg("Profile and operating mode updated successfully!");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF665A]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-3xl border border-[#E5E3DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#242424] text-xl font-black text-[#FFD34E]">
              {fullName ? fullName.slice(0, 2).toUpperCase() : "PM"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#242424]">{fullName || "Playmate Player"}</h1>
                {profile?.is_verified && <ShieldCheck className="h-5 w-5 text-[#55CDA5]" />}
              </div>
              <p className="text-sm text-[#5C5C58]">
                Reliability Score: <span className="font-bold text-[#242424]">{profile?.reliability_score ?? 5.0} / 5.0</span>
              </p>
            </div>
          </div>

          {/* Mode Switcher Badge */}
          <div className="flex items-center gap-2 rounded-full border border-[#E5E3DC] bg-[#FAF8F3] p-1.5">
            <button
              type="button"
              onClick={() => setActiveMode("joiner")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                activeMode === "joiner" ? "bg-[#242424] text-white shadow-2xs" : "text-[#5C5C58]"
              }`}
            >
              <Compass className="h-3.5 w-3.5" /> Joiner
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("planner")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                activeMode === "planner" ? "bg-[#FF665A] text-white shadow-2xs" : "text-[#5C5C58]"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Planner
            </button>
          </div>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleUpdate} className="mt-8 space-y-5 border-t border-[#F0F0ED] pt-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs font-bold uppercase text-[#242424]">
                Full Name
              </Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 rounded-xl border-[#E5E3DC] bg-[#FAF8F3]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs font-bold uppercase text-[#242424]">
                Username
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="tabish_abrar"
                className="h-11 rounded-xl border-[#E5E3DC] bg-[#FAF8F3]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city" className="text-xs font-bold uppercase text-[#242424]">
              Primary City
            </Label>
            <select
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E5E3DC] bg-[#FAF8F3] px-3 text-sm font-medium text-[#242424]"
            >
              {INITIAL_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bio" className="text-xs font-bold uppercase text-[#242424]">
              Player Bio
            </Label>
            <textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Padel enthusiast in F-7 & F-8. Always looking for intermediate doubles partners!"
              className="w-full rounded-xl border border-[#E5E3DC] bg-[#FAF8F3] p-3 text-sm text-[#242424]"
            />
          </div>

          {successMsg && (
            <div className="rounded-xl border border-[#55CDA5] bg-[#EAF8F3] px-4 py-3 text-xs font-semibold text-[#1E7E5F]">
              {successMsg}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="h-11 rounded-full bg-[#242424] px-8 font-bold text-white transition-colors hover:bg-[#FF665A]"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}