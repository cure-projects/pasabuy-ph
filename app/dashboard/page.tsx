"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

interface Event {
  id: string;
  title: string;
  location: string;
  join_code: string;
  start_time: string;
  end_time: string;
  creator_id: string;
}

export default function DashboardPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<Event[]>([]);

  function getGreeting() {
    const hour = new Date().getHours();

    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";

    return "Good Evening";
  }

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();

      if (profileData) {
        setFullName(profileData.full_name);
      }

      // EVENTS CREATED

      const { data: createdEvents, error: createdError } =
        await supabase
          .from("events")
          .select("*")
          .eq("creator_id", user.id)
          .order("created_at", {
            ascending: false,
          });

      if (!createdError && createdEvents) {
        setEvents(createdEvents);
      }

      // EVENTS JOINED

      const { data: participantRows } =
        await supabase
          .from("participants")
          .select("event_id")
          .eq("user_id", user.id);

      if (
        participantRows &&
        participantRows.length > 0
      ) {
        const eventIds = participantRows.map(
          (p) => p.event_id
        );

        const {
          data: joinedEventData,
          error: joinedError,
        } = await supabase
          .from("events")
          .select("*")
          .in("id", eventIds);

        if (!joinedError && joinedEventData) {
          const filteredJoinedEvents =
            joinedEventData.filter(
              (event) =>
                event.creator_id !== user.id
            );

          setJoinedEvents(filteredJoinedEvents);
        }
      }
    }

    loadProfile();
  }, [router]);

  return (
    <main className="min-h-screen bg-[#F5F5F0] p-8">

      <h1 className="text-5xl font-bold text-[#98A94A]">
        PasaBuy PH
      </h1>

      <h2 className="text-2xl mt-4 text-gray-700">
        {getGreeting()}, {fullName || "User"}! 👋
      </h2>

      <p className="text-gray-500 mt-2">
        Ready to start a new PasaBuy today?
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-10">

        <button
          onClick={() =>
            router.push("/events/create")
          }
          className="bg-[#98A94A] hover:opacity-90 text-white p-6 rounded-xl text-lg font-semibold"
        >
          Create PasaBuy Event
        </button>

        <button
          onClick={() =>
            router.push("/events/join")
          }
          className="border border-[#98A94A] hover:bg-[#98A94A] hover:text-white text-[#98A94A] p-6 rounded-xl text-lg font-semibold transition"
        >
          Join PasaBuy Event
        </button>

      </div>

      {/* EVENTS CREATED */}

      <div className="mt-14 border-t pt-8">

        <h2 className="text-3xl font-bold text-gray-800">
          📢 Events You Created
        </h2>

        <p className="text-gray-500 mt-2">
          Manage your active PasaBuy sessions.
        </p>

        {events.length === 0 ? (
          <div className="mt-6 bg-white rounded-xl shadow-sm p-6">
            <p className="text-gray-500">
              You haven't created any PasaBuy events yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 mt-6">
            {events.map((event) => (
              <div
                key={event.id}
                className="bg-white rounded-xl shadow-sm p-6 border"
              >
                <h3 className="text-xl font-bold text-[#98A94A]">
                  {event.title}
                </h3>

                <p className="text-gray-600 mt-1">
                  📍 {event.location}
                </p>

                <p className="text-gray-600 mt-2">
                  🔑 Code: {event.join_code}
                </p>

                <p className="text-gray-500 text-sm mt-2">
                  Start:{" "}
                  {new Date(
                    event.start_time
                  ).toLocaleString()}
                </p>

                <p className="text-gray-500 text-sm">
                  End:{" "}
                  {new Date(
                    event.end_time
                  ).toLocaleString()}
                </p>

                <button
                  onClick={() =>
                    router.push(
                      `/events/${event.id}`
                    )
                  }
                  className="mt-4 bg-[#98A94A] hover:opacity-90 text-white px-4 py-2 rounded-lg"
                >
                  Open Event
                </button>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* EVENTS JOINED */}

      <div className="mt-12 border-t pt-8">

        <h2 className="text-3xl font-bold text-gray-800">
          🛒 Events You Joined
        </h2>

        <p className="text-gray-500 mt-2">
          Track orders from events created by other users.
        </p>

        {joinedEvents.length === 0 ? (
          <div className="mt-6 bg-white rounded-xl shadow-sm p-6">
            <p className="text-gray-500">
              You haven't joined any PasaBuy events yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 mt-6">
            {joinedEvents.map((event) => (
              <div
                key={event.id}
                className="bg-white rounded-xl shadow-sm p-6 border"
              >
                <h3 className="text-xl font-bold text-[#98A94A]">
                  {event.title}
                </h3>

                <p className="text-gray-600 mt-1">
                  📍 {event.location}
                </p>

                <p className="text-gray-600 mt-2">
                  🔑 Code: {event.join_code}
                </p>

                <p className="text-gray-500 text-sm mt-2">
                  Start:{" "}
                  {new Date(
                    event.start_time
                  ).toLocaleString()}
                </p>

                <p className="text-gray-500 text-sm">
                  End:{" "}
                  {new Date(
                    event.end_time
                  ).toLocaleString()}
                </p>

                <button
                  onClick={() =>
                    router.push(
                      `/events/${event.id}`
                    )
                  }
                  className="mt-4 bg-[#98A94A] hover:opacity-90 text-white px-4 py-2 rounded-lg"
                >
                  Open Event
                </button>
              </div>
            ))}
          </div>
        )}

      </div>

    </main>
  );
}