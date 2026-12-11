"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Radio, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const { error } = await createClient().auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message);
      setSubmitting(false);
      return;
    }

    // Only allow redirects back to pages inside this app.
    const next = searchParams.get("next");
    const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    router.replace(target);
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#12a18d] via-[#0d7869] to-[#0a483f] px-4 font-sans">
      <div className="w-full max-w-sm bg-[#182622]/95 border border-emerald-800/40 rounded-3xl shadow-2xl p-8">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full border border-emerald-400/50 flex items-center justify-center bg-emerald-950/40 text-emerald-400">
            <Radio className="w-6 h-6" />
          </div>
          <span className="text-3xl font-bold tracking-wide text-white">Sentree</span>
        </div>
        <p className="text-center text-xs text-slate-400 mb-8">Sign in to the monitoring dashboard</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email
            </label>
            <div className="flex items-center gap-2 bg-[#0f1c18] border border-emerald-900/50 rounded-xl px-3 py-2.5 focus-within:border-emerald-500">
              <Mail className="w-4 h-4 text-slate-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                placeholder="you@email.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <div className="flex items-center gap-2 bg-[#0f1c18] border border-emerald-900/50 rounded-xl px-3 py-2.5 focus-within:border-emerald-500">
              <Lock className="w-4 h-4 text-slate-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="text-slate-400 hover:text-slate-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-[#0d7869] hover:bg-[#12a18d] disabled:opacity-60 text-white font-medium text-sm transition"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-500 mt-6">
          Accounts are created by an administrator.
        </p>
      </div>
    </div>
  );
}
