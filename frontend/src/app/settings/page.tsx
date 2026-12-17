"use client";

/**
 * Account settings — read-only profile view plus session actions.
 * Profile editing / account deletion are not implemented server-side, so
 * the page says so explicitly rather than showing dead controls.
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  KeyRound,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/context/AuthContext";

function SettingsInner() {
  const { user, refresh, logout } = useAuth();

  const rows: { label: string; value: string }[] = [
    { label: "Name", value: user?.full_name ?? "—" },
    { label: "Email", value: user?.email ?? "—" },
    {
      label: "Sign in method",
      value: user?.auth_provider === "google" ? "Google" : "Email and password",
    },
    { label: "Email verified", value: user?.email_verified ? "Yes" : "No" },
  ];

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <PageHeader
          icon={SettingsIcon}
          hue="#94a3b8"
          title={
            <>
              Account <span className="text-gradient">settings</span>
            </>
          }
          subtitle="Manage your sign in and review the account details ShopMate stores."
          actions={
            <button
              type="button"
              className="btn-ghost flex items-center gap-1.5 text-sm"
              onClick={() => void refresh()}
            >
              <RefreshCw size={14} /> Refresh profile
            </button>
          }
        />

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06, duration: 0.35 }}
          className="card mt-5 p-5 sm:p-6"
        >
          <h2 className="display flex items-center gap-2 font-semibold">
            <BadgeCheck size={17} className="text-accent-2" /> Profile
          </h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {rows.map((row) => (
              <div
                key={row.label}
                className="glass-soft rounded-xl px-3.5 py-3"
              >
                <dt className="text-xs uppercase tracking-wide text-muted">
                  {row.label}
                </dt>
                <dd className="mt-1 truncate font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>

          <div className="edge-line my-5" aria-hidden />

          <div className="flex flex-wrap gap-2">
            <Link href="/reset-password" className="btn-ghost flex items-center gap-1.5 text-sm">
              <KeyRound size={14} /> Change password
            </Link>
            <button
              type="button"
              className="btn-ghost flex items-center gap-1.5 text-sm"
              onClick={() => void logout()}
              data-testid="settings-logout"
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </motion.section>

        <p className="glass-soft mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-xs leading-relaxed text-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-success" />
          Profile editing and account deletion are not currently available. Your
          credentials are validated by the backend API, never by this interface.
        </p>
      </main>
    </>
  );
}

export default function SettingsPage() {
  return (
    <AuthGuard>
      <SettingsInner />
    </AuthGuard>
  );
}
