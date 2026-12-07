"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle, Clock, Loader2, MapPin, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { SPORTS_CATALOG } from "@/lib/constants/sports";
import { ActivityChat } from "@/components/ui/chat/ActivityChat";

interface ActivityDetail {
  id: string;
  organizer_id: string;
  sport_id: string;
  activity_type: string;
  title: string;
  description: string | null;
  city: string;
  area: string;
  venue_name: string | null;
  starts_at: string;
  total_players: number;
  confirmed_players: number;
  price_per_person: number;
  pricing_mode: string;
  skill_level: string;
  required_positions: string | null;
  status: string;
}

interface Participant {
  id: string;
  user_id: string;
  role: string;
  agreed_price: number;
  profiles: {
    full_name: string;
    is_verified: boolean;
    reliability_score: number;
  };
}

interface JoinRequest {
  id: string;
  user_id: string;
  message: string | null;
  offered_price: number | null;
  status: string;
  profiles: {
    full_name: string;
    reliability_score: number;
  };
}

export default function ActivityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityDetail | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  const [message, setMessage] = useState("");
  const [offeredPrice, setOfferedPrice] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);

      const [actRes, partRes, reqRes] = await Promise.all([
        supabase.from("activities").select("*").eq("id", id).single(),
        supabase
          .from("activity_participants")
          .select("id, user_id, role, agreed_price, profiles(full_name, is_verified, reliability_score)")
          .eq("activity_id", id),
        supabase
          .from("join_requests")
          .select("id, user_id, message, offered_price, status, profiles(full_name, reliability_score)")
          .eq("activity_id", id),
      ]);

      if (actRes.data) setActivity(actRes.data);
      if (partRes.data) setParticipants(partRes.data as unknown as Participant[]);
      if (reqRes.data) setRequests(reqRes.data as unknown as JoinRequest[]);
      setLoading(false);
    }

    loadData();
  }, [id, supabase]);

  async function handleJoinRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUserId || !activity) return;
    setSubmittingReq(true);
    setActionError(null);
    setReqSuccess(null);

    const priceVal = activity.pricing_mode === "negotiable" && offeredPrice ? Number(offeredPrice) : activity.price_per_person;

    const { error } = await supabase.from("join_requests").insert({
      activity_id: activity.id,
      user_id: currentUserId,
      message: message.trim() || null,
      offered_price: priceVal,
      status: "requested",
    });

    if (error) {
      setActionError(error.message);
    } else {
      setReqSuccess("Join request submitted successfully!");
      const { data } = await supabase
        .from("join_requests")
        .select("id, user_id, message, offered_price, status, profiles(full_name, reliability_score)")
        .eq("activity_id", id);
      if (data) setRequests(data as unknown as JoinRequest[]);
    }
    setSubmittingReq(false);
  }

  async function handleApproveRequest(requestId: string) {
    setActionError(null);
    const { error } = await supabase.rpc("approve_join_request", { p_request_id: requestId });
    if (error) {
      setActionError(error.message);
    } else {
      router.refresh();
      window.location.reload();
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF665A]" />
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[#242424]">Activity not found</h1>
        <p className="mt-2 text-sm text-[#5C5C58]">This match may have been cancelled or removed.</p>
        <Link
          href="/explore"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#242424] px-6 text-sm font-bold text-white"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const sport = SPORTS_CATALOG.find((s) => s.id === activity.sport_id);
  const isOrganizer = currentUserId === activity.organizer_id;
  const isParticipant = participants.some((p) => p.user_id === currentUserId);
  const hasRequested = requests.some((r) => r.user_id === currentUserId);
  const spotsLeft = Math.max(0, activity.total_players - activity.confirmed_players);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/explore" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C5C58] hover:text-[#242424]">
        <ArrowLeft className="h-4 w-4" /> Back to Explore
      </Link>

      <div className="mt-4 rounded-3xl border border-[#E5E3DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-3.5 py-1 text-xs font-extrabold text-[#242424]"
              style={{ backgroundColor: sport?.color ?? "#FFD34E" }}
            >
              {sport?.name ?? activity.sport_id}
            </span>
            <Badge variant="secondary" className="rounded-full bg-[#FAF8F3] text-xs font-semibold text-[#5C5C58]">
              {activity.activity_type.replace(/_/g, " ")}
            </Badge>
          </div>
          <span className="text-lg font-extrabold text-[#242424]">
            {activity.price_per_person === 0 ? "Free" : `Rs. ${activity.price_per_person.toLocaleString()} / person`}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold text-[#242424]">{activity.title}</h1>
        
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-[#5C5C58]">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#FF665A]" />
            {activity.venue_name || "Venue decided together"} ({activity.area}, {activity.city})
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#58B9E8]" />
            {new Date(activity.starts_at).toLocaleString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>

        {activity.description && (
          <div className="mt-6 rounded-2xl border border-[#E5E3DC] bg-[#FAF8F3] p-4 text-sm text-[#242424]">
            <p className="font-bold uppercase text-[11px] text-[#5C5C58]">Match Notes</p>
            <p className="mt-1 leading-relaxed">{activity.description}</p>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E5E3DC] p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase text-[#242424]">
              <Users className="h-4 w-4 text-[#55CDA5]" /> Confirmed Roster ({activity.confirmed_players}/{activity.total_players})
            </h2>
            <div className="mt-4 space-y-3">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-[#FAF8F3] p-3 text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#242424] font-bold text-[#FFD34E]">
                      {p.profiles.full_name.slice(0, 2).toUpperCase()}
                    </span>
                    <span>{p.profiles.full_name}</span>
                    {p.profiles.is_verified && <ShieldCheck className="h-4 w-4 text-[#55CDA5]" />}
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#5C5C58]">
                    {p.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E3DC] bg-[#FAF8F3] p-5">
            <h2 className="text-sm font-extrabold uppercase text-[#242424]">Match Status</h2>
            <div className="mt-3">
              <p className="text-xs font-semibold text-[#5C5C58]">
                Open Spots: <span className="font-extrabold text-[#2E8B6D]">{spotsLeft} remaining</span>
              </p>
            </div>

            {isOrganizer ? (
              <div className="mt-4 rounded-xl border border-[#55CDA5] bg-[#EAF8F3] p-3 text-xs font-semibold text-[#1E7E5F]">
                You are organizing this match. Review join requests below.
              </div>
            ) : isParticipant ? (
              <div className="mt-4 rounded-xl border border-[#55CDA5] bg-[#EAF8F3] p-3 text-xs font-semibold text-[#1E7E5F]">
                <CheckCircle className="mb-1 h-4 w-4 inline mr-1" /> You are confirmed for this match!
              </div>
            ) : hasRequested ? (
              <div className="mt-4 rounded-xl border border-[#FFD34E] bg-[#FFF9E6] p-3 text-xs font-semibold text-[#8A6700]">
                Your join request has been submitted to the organizer.
              </div>
            ) : spotsLeft === 0 ? (
              <div className="mt-4 rounded-xl border border-[#FF665A]/40 bg-[#FFECEA] p-3 text-xs font-semibold text-[#B42318]">
                Match is currently at full capacity.
              </div>
            ) : (
              <form onSubmit={handleJoinRequest} className="mt-4 space-y-3">
                {activity.pricing_mode === "negotiable" && (
                  <div className="space-y-1">
                    <Label htmlFor="offer" className="text-[11px] font-bold uppercase text-[#242424]">
                      Your Price Offer (PKR)
                    </Label>
                    <Input
                      id="offer"
                      type="number"
                      value={offeredPrice}
                      onChange={(e) => setOfferedPrice(e.target.value)}
                      placeholder={`Listed: Rs. ${activity.price_per_person}`}
                      className="h-10 rounded-xl bg-white text-xs"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor="msg" className="text-[11px] font-bold uppercase text-[#242424]">
                    Message to Organizer (Optional)
                  </Label>
                  <Input
                    id="msg"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Ready to play! Can bring extra balls."
                    className="h-10 rounded-xl bg-white text-xs"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submittingReq}
                  className="h-10 w-full rounded-full bg-[#242424] text-xs font-bold text-white hover:bg-[#FF665A]"
                >
                  {submittingReq ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join Match"}
                </Button>
              </form>
            )}

            {reqSuccess && <p className="mt-3 text-xs font-semibold text-[#1E7E5F]">{reqSuccess}</p>}
            {actionError && <p className="mt-3 text-xs font-semibold text-[#B42318]">{actionError}</p>}
          </div>
        </div>

        {isOrganizer && requests.filter((r) => r.status === "requested").length > 0 && (
          <div className="mt-8 border-t border-[#F0F0ED] pt-6">
            <h2 className="text-lg font-extrabold text-[#242424]">Pending Join Requests</h2>
            <div className="mt-4 space-y-3">
              {requests
                .filter((r) => r.status === "requested")
                .map((req) => (
                  <div key={req.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E3DC] bg-[#FAF8F3] p-4">
                    <div>
                      <p className="text-sm font-extrabold text-[#242424]">{req.profiles.full_name}</p>
                      <p className="text-xs text-[#5C5C58]">
                        Reliability: {req.profiles.reliability_score} / 5.0 {req.offered_price ? `• Offered: Rs. ${req.offered_price}` : ""}
                      </p>
                      {req.message && <p className="mt-1 text-xs italic text-[#242424]">&ldquo;{req.message}&rdquo;</p>}
                    </div>
                    <Button
                      type="button"
                      onClick={() => handleApproveRequest(req.id)}
                      className="h-9 rounded-full bg-[#55CDA5] px-5 text-xs font-bold text-[#242424] hover:bg-[#44b892]"
                    >
                      Approve &amp; Add to Roster
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {(isOrganizer || isParticipant) && (
          <div className="mt-8 border-t border-[#F0F0ED] pt-6">
            <h2 className="mb-4 text-lg font-extrabold text-[#242424]">Match Discussion</h2>
            <ActivityChat activityId={activity.id} />
          </div>
        )}
      </div>
    </div>
  );
}