"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Login successful!");
    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen flex justify-center items-center bg-[#F5F5F0] px-4">
      <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">

        <h1 className="text-4xl font-bold text-[#98A94A] mb-2 text-center">
          PasaBuy PH
        </h1>

        <p className="text-center text-gray-500 mb-6">
          Welcome Back
        </p>

        <input
          className="w-full border border-gray-300 p-3 rounded-lg mb-3 text-black placeholder-gray-500"
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full border border-gray-300 p-3 rounded-lg mb-5 text-black placeholder-gray-500"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-[#98A94A] text-white p-3 rounded-lg font-semibold"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <div className="text-center mt-6">
          <p className="text-gray-500 text-sm">
            Don't have an account?
          </p>

          <Link
            href="/register"
            className="text-[#98A94A] font-semibold hover:underline"
          >
            Register
          </Link>
        </div>

      </div>
    </main>
  );
}