"use client";

import { useEffect, useState, useRef } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

interface ChatMessage {
  id: string;
  activity_id: string;
  user_id: string;
  message: string;
  created_at: string;
  profiles: {
    full_name: string;
  };
}

export function ActivityChat({ activityId }: { activityId: string }) {
  const supabase = createClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function initChat() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);

      const { data } = await supabase
        .from("activity_messages")
        .select("id, activity_id, user_id, message, created_at, profiles(full_name)")
        .eq("activity_id", activityId)
        .order("created_at", { ascending: true });

      if (data) setMessages(data as unknown as ChatMessage[]);
    }

    initChat();

    const channel = supabase
      .channel(`room:${activityId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_messages",
          filter: `activity_id=eq.${activityId}`,
        },
        async (payload) => {
          const newMsg = payload.new as ChatMessage;
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", newMsg.user_id)
            .single();

          const completeMsg: ChatMessage = {
            ...newMsg,
            profiles: { full_name: profile?.full_name ?? "Player" },
          };

          setMessages((prev) => [...prev, completeMsg]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activityId, supabase]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!inputText.trim() || !currentUserId) return;
    setSending(true);

    await supabase.from("activity_messages").insert({
      activity_id: activityId,
      user_id: currentUserId,
      message: inputText.trim(),
    });

    setInputText("");
    setSending(false);
  }

  return (
    <div className="flex flex-col h-[380px] rounded-2xl border border-[#E5E3DC] bg-white overflow-hidden shadow-2xs">
      <div className="border-b border-[#E5E3DC] bg-[#FAF8F3] px-4 py-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#242424]">Match Group Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <p className="text-center text-xs text-[#5C5C58] pt-12">No messages yet. Say hello to your squad!</p>
        ) : (
          messages.map((m) => {
            const isMe = m.user_id === currentUserId;
            return (
              <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <span className="text-[10px] font-bold text-[#5C5C58] mb-0.5 px-1">{m.profiles?.full_name ?? "Player"}</span>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    isMe ? "bg-[#242424] text-white rounded-br-xs" : "bg-[#FAF8F3] text-[#242424] border border-[#E5E3DC] rounded-bl-xs"
                  }`}
                >
                  {m.message}
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[#E5E3DC] bg-[#FAF8F3] p-3">
        <Input
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type a message to confirmed players..."
          className="h-10 rounded-xl bg-white text-xs border-[#E5E3DC]"
        />
        <Button
          type="submit"
          disabled={sending || !inputText.trim()}
          className="h-10 w-10 shrink-0 rounded-xl bg-[#242424] text-white hover:bg-[#FF665A]"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}