//import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F5F5F0] flex flex-col justify-center items-center">

      <h1 className="text-6xl font-bold text-[#98A94A]">
        PasaBuy PH
      </h1>

      <p className="mt-4 text-lg text-gray-700">
        Shop Together. Order Smarter.
      </p>

      <div className="flex gap-4 mt-8">
        <Link href="/login">
          <button className="bg-[#98A94A] text-white px-6 py-3 rounded-xl">
            Login
          </button>
        </Link>

        <Link href="/register">
          <button className="border border-[#98A94A] text-[#98A94A] px-6 py-3 rounded-xl">
            Register
          </button>
        </Link>
      </div>

    </main>
  );
}