"use client";

import { useState } from "react";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { FaFacebookF } from "react-icons/fa";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  

  async function handleRegister() {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        alert(error.message);
        return;
      }

      if (data.user) {
        const { error: profileError } = await supabase
          .from("profiles")
          .insert({
            id: data.user.id,
            full_name: fullName,
            email: email,
            role: "consumer",
          });

        if (profileError) {
            console.error("PROFILE ERROR:", profileError);
            alert(JSON.stringify(profileError));
            return;
        }
      }

      alert("Account created successfully! Please Proceed with login");
      router.push("/login")
    } catch (err) {
      console.error(err);
      alert("Something went wrong.");
    }
  }

  return (
    <main className="min-h-screen flex justify-center items-center bg-[#F5F5F0] px-4">
      <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">

        <h1 className="text-4xl font-bold text-[#98A94A] mb-2 text-center">
          PasaBuy PH
        </h1>

        <p className="text-center text-gray-500 mb-6">
          Shop Together. Order Smarter.
        </p>

        <input
          className="w-full border border-gray-300 p-3 rounded-lg mb-3 text-black placeholder-gray-500"
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <input
          className="w-full border border-gray-300 p-3 rounded-lg mb-3 text-black placeholder-gray-500"
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full border border-gray-300 p-3 rounded-lg mb-5 text-black placeholder-gray-500"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleRegister}
          className="w-full bg-[#98A94A] hover:opacity-90 text-white p-3 rounded-lg font-semibold"
        >
          Register
        </button>

        <div className="flex items-center my-6">
          <div className="flex-grow border-t border-gray-300"></div>
          <span className="mx-4 text-gray-500 text-sm">OR</span>
          <div className="flex-grow border-t border-gray-300"></div>
        </div>

        <button
          type="button"
          className="w-full border border-gray-300 p-3 rounded-lg flex items-center justify-center gap-3 mb-3 text-black hover:bg-gray-50"
        >
          <FcGoogle size={24} />
          Continue with Google
        </button>

        <button
          type="button"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg flex items-center justify-center gap-3"
        >
          <FaFacebookF size={18} />
          Continue with Facebook
        </button>

        <div className="text-center mt-6">
          <p className="text-gray-500 text-sm">
            Already have an account?
          </p>

          <Link
            href="/login"
            className="text-[#98A94A] font-semibold hover:underline"
          >
            Login
          </Link>
        </div>

      </div>
    </main>
  );
}