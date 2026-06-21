"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function JoinEventPage() {
  const router = useRouter();

  const [joinCode, setJoinCode] = useState("");

async function handleJoin() {
  try {

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please login first.");
      return;
    }

    const { data: event, error } = await supabase
      .from("events")
      .select("*")
      .eq("join_code", joinCode.trim().toUpperCase())
      .single();

    if (error || !event) {
      alert("Invalid event code.");
      return;
    }

    if (event.creator_id === user.id) {
     alert("You are the owner of this event.");
    router.push(`/events/${event.id}`);
    return;
    }

    const { error: joinError } = await supabase
      .from("participants")
      .insert({
        event_id: event.id,
        user_id: user.id,
      });

    if (
      joinError &&
      !joinError.message.includes("duplicate")
    ) {
      alert(joinError.message);
      return;
    }


    alert("Successfully joined event!");

    router.push(`/events/${event.id}`);



  } catch (err) {
    console.error(err);
    alert("Failed to join event.");
  }
}

  return (
    <main className="min-h-screen bg-[#F5F5F0] flex items-center justify-center">
      <div className="bg-white p-8 rounded-2xl shadow-sm w-full max-w-md">

        <h1 className="text-3xl font-bold text-[#98A94A] mb-6">
          Join Event
        </h1>

        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="PB-XXXXXX"
          className="w-full border rounded-lg p-3 mb-4 text-black"
        />

        <button
          onClick={handleJoin}
          className="w-full bg-[#98A94A] text-white rounded-lg p-3"
        >
          Join
        </button>

      </div>
    </main>
  );
}