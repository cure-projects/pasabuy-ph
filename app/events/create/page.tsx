"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function CreateEventPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [loading, setLoading] = useState(false);

  function generateJoinCode() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "PB-";

    for (let i = 0; i < 6; i++) {
      result += chars.charAt(
        Math.floor(Math.random() * chars.length)
      );
    }

    return result;
  }

async function handleCreateEvent() {
  try {
    setLoading(true);

    const start = new Date(startTime);
    const end = new Date(endTime);
    const now = new Date();

    if (!title.trim()) {
      alert("Event name is required.");
      return;
    }

    if (!location.trim()) {
      alert("Location is required.");
      return;
    }

    if (!startTime || !endTime) {
      alert("Please select both start and end date.");
      return;
    }

    if (start < now) {
      alert("Start date cannot be in the past.");
      return;
    }

    if (end <= start) {
      alert("End date must be later than the start date.");
      return;
    }

    const durationHours =
      (end.getTime() - start.getTime()) /
      (1000 * 60 * 60);

    if (durationHours < 1) {
      alert("Event must last at least 1 hour.");
      return;
    }

    if (durationHours > 24 * 30) {
      alert("Event cannot exceed 30 days.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please login first.");
      router.push("/login");
      return;
    }

    const joinCode = generateJoinCode();

    // FIX TIMEZONE HERE
    const startUTC = new Date(startTime).toISOString();
    const endUTC = new Date(endTime).toISOString();

    const { error } = await supabase
      .from("events")
      .insert({
        creator_id: user.id,
        title,
        description,
        location,
        start_time: startUTC,
        end_time: endUTC,
        join_code: joinCode,
      });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    alert(
      `Event created successfully!\n\nCode: ${joinCode}`
    );

    router.push("/dashboard");

  } catch (err) {
    console.error(err);
    alert("Failed to create event.");
  } finally {
    setLoading(false);
  }
}


  return (
    <main className="min-h-screen bg-[#F5F5F0] p-8">

      <button
        onClick={() => router.push("/dashboard")}
        className="mb-6 text-[#98A94A] font-semibold hover:underline"
      >
        ← Back to Dashboard
      </button>

      <div className="max-w-3xl mx-auto bg-white p-8 rounded-2xl shadow-sm">

        <h1 className="text-4xl font-bold text-[#98A94A]">
          Create PasaBuy Event
        </h1>

        <p className="text-gray-500 mt-2">
          Set up a new PasaBuy event and invite participants.
        </p>

        <div className="mt-8 space-y-5">

          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Event Name
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-black"
              placeholder="e.g. SM Fairview Grocery Run"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Location
            </label>

            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-black"
              placeholder="e.g. SM Fairview"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Start Date & Time
            </label>

            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-black"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">
              End Date & Time
            </label>

            <input
              type="datetime-local"
              value={endTime}
              min={startTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-black"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Description
            </label>

            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-black"
              placeholder="Describe your PasaBuy event..."
            />
          </div>

          <button
            onClick={handleCreateEvent}
            disabled={loading}
            className="w-full bg-[#98A94A] hover:opacity-90 text-white p-4 rounded-xl font-semibold"
          >
            {loading ? "Creating..." : "Create Event"}
          </button>

        </div>

      </div>

    </main>
  );
}