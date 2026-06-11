"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const body = mode === "login" ? { email, password } : { email, username, password };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Something went wrong");
      return;
    }

    router.push("/channels/dm");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-discord-darker">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            {mode === "login" ? "Welcome back!" : "Create an account"}
          </h1>
          <p className="text-discord-muted">
            {mode === "login" ? "We're so excited to see you again!" : "Join the community today"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-bold text-discord-muted uppercase mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full bg-discord-dark border-none rounded px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-discord-accent"
                placeholder="cooluser"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-discord-muted uppercase mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-discord-dark border-none rounded px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-discord-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-discord-muted uppercase mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full bg-discord-dark border-none rounded px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-discord-accent"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-discord-accent hover:bg-discord-accent-hover text-white font-medium py-2.5 rounded transition-colors disabled:opacity-50"
          >
            {loading ? "Loading..." : mode === "login" ? "Log In" : "Continue"}
          </button>
        </form>

        <p className="text-sm text-discord-muted mt-4">
          {mode === "login" ? (
            <>
              Need an account?{" "}
              <Link href="/register" className="text-blue-400 hover:underline">
                Register
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-blue-400 hover:underline">
                Log In
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
