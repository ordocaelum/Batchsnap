"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { HardHat, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const supabase = createSupabaseBrowserClient();

    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice("Check your inbox to confirm your email, then sign in.");
          setMode("signin");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }

      const next = searchParams.get("next");
      router.replace(next && next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-2">
        <HardHat className="h-7 w-7 text-safety-dark" aria-hidden />
        <span className="text-xl font-black tracking-tight">BatchSnap</span>
      </div>

      <h1 className="text-2xl font-black tracking-tight">
        {mode === "signin" ? "Contractor Sign In" : "Create Contractor Account"}
      </h1>
      <p className="mt-1 text-sm text-ink-soft/70">
        {mode === "signin"
          ? "Access your project ledger and dispatch pour logs."
          : "Start dispatching municipal pour logs in minutes."}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-soft/70">
            Email
          </span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border-2 border-ink/20 bg-white px-4 py-3.5 text-base font-semibold focus:border-ink focus:outline-none"
            placeholder="you@yourcompany.com"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-soft/70">
            Password
          </span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border-2 border-ink/20 bg-white px-4 py-3.5 text-base font-semibold focus:border-ink focus:outline-none"
            placeholder="Minimum 8 characters"
          />
        </label>

        {error && (
          <p className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-lg bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 py-4 text-lg font-bold text-safety active:scale-[0.98] disabled:opacity-60"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {mode === "signin" ? "Sign In" : "Create Account"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setError(null);
        }}
        className="mt-6 text-sm font-bold text-ink-soft underline underline-offset-4"
      >
        {mode === "signin"
          ? "New contractor? Create an account"
          : "Already registered? Sign in"}
      </button>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
