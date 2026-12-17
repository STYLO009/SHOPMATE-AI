"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { KeyRound, Mail, Sparkles } from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthShell from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { auth as authApi, system, ApiRequestError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  /**
   * Google OAuth needs client credentials on the backend. When they are
   * absent the endpoint answers 503 with a JSON body, so instead of
   * navigating blindly we ask /api/health first and explain inline.
   */
  const [googleState, setGoogleState] = useState<
    "unknown" | "ready" | "unavailable"
  >("unknown");

  const onGoogleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (googleState === "unavailable") {
      e.preventDefault();
      return;
    }
    if (googleState === "ready") return; // known good — let the link navigate
    e.preventDefault();
    try {
      const health = await system.health();
      if (health.checks?.google_oauth === "configured") {
        setGoogleState("ready");
        window.location.assign(authApi.googleLoginUrl());
      } else {
        setGoogleState("unavailable");
      }
    } catch {
      // Backend unreachable — let the link speak for itself.
      window.location.assign(authApi.googleLoginUrl());
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Sign in failed. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email) {
      setError("Enter your email first, then request a reset link.");
      return;
    }
    try {
      await authApi.forgotPassword(email);
      setResetSent(true);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Request failed.");
    }
  };

  return (
    <>
      <Navbar />
      <AuthShell
        title={
          <>
            Welcome <span className="text-gradient">back</span>
          </>
        }
        subtitle="Sign in to continue your shopping research."
        footer={
          <>
            New to ShopMate AI?{" "}
            <Link href="/signup" className="text-accent hover:underline">
              Create an account
            </Link>
          </>
        }
        side={
          <>
            <p className="display text-lg font-semibold leading-snug text-foreground">
              Pick up exactly where you left off — budget, usage and preferences
              carry across turns.
            </p>
            <ul className="flex flex-col gap-3 text-muted">
              {[
                "Persistent conversation memory",
                "Saved items & watchlists",
                "Price-deal alerts",
                "Explainable ranking",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-2" />
                  {t}
                </li>
              ))}
            </ul>
          </>
        }
      >
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4" data-testid="login-form">
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Email</span>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-3.5 text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input pl-9"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Password</span>
            <div className="relative">
              <KeyRound size={15} className="absolute left-3 top-3.5 text-muted" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pl-9"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
          </label>

          {error && (
            <p
              className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
              role="alert"
            >
              {error}
            </p>
          )}
          {resetSent && (
            <p
              className="rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-sm text-success"
              role="status"
            >
              If an account exists for that email, a reset link has been sent.
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary"
            data-testid="login-submit"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={forgot}
            className="text-muted underline hover:text-foreground"
          >
            Forgot password?
          </button>
          <Link href="/reset-password" className="text-accent hover:underline">
            Reset via email
          </Link>
        </div>

        <div className="mt-5 flex items-center gap-3 text-xs text-muted">
          <span className="edge-line flex-1" aria-hidden />
          or
          <span className="edge-line flex-1" aria-hidden />
        </div>

        <a
          href={authApi.googleLoginUrl()}
          onClick={onGoogleClick}
          className="btn-ghost mt-4 flex items-center justify-center gap-2"
          data-testid="google-login"
        >
          <Sparkles size={15} className="text-accent-2" />
          Continue with Google
        </a>
        {googleState === "unavailable" && (
          <p
            role="status"
            className="mt-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning"
          >
            Google sign-in isn&apos;t configured on this server. Use your email
            and password instead.
          </p>
        )}
      </AuthShell>
    </>
  );
}
