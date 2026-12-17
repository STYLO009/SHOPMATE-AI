"use client";

/**
 * Landing page — glass hero, brand marquee, capability grid, how-it-works
 * and CTA. Motion is entirely Framer Motion (entrances + `whileInView`
 * reveals), which replaced the previous GSAP scroll trigger so the app
 * ships one motion runtime instead of two. The hero visual is the
 * dependency-free CSS/SVG prism orb (see components/HeroScene).
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  GitCompareArrows,
  LineChart,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Tags,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import HeroScene from "@/components/HeroScene";

const FEATURES = [
  {
    icon: MessageSquare,
    title: "Agentic research",
    text: "A LangGraph workflow routes each question through only the agents it needs — search, compare, reviews, specs, advice.",
    hue: "#22d3ee",
    glow: "from-cyan-500/25 to-blue-500/5",
    iconColor: "text-cyan-400",
  },
  {
    icon: GitCompareArrows,
    title: "Honest comparisons",
    text: "Side-by-side diffs flag missing specs and stale data instead of pretending every field is known.",
    hue: "#f472b6",
    glow: "from-pink-500/25 to-rose-500/5",
    iconColor: "text-pink-400",
  },
  {
    icon: LineChart,
    title: "Explainable ranking",
    text: "Every score breaks down into spec, budget, preference and review factors — with reasons you can read.",
    hue: "#a78bfa",
    glow: "from-violet-500/25 to-indigo-500/5",
    iconColor: "text-violet-400",
  },
  {
    icon: Tags,
    title: "Labelled sample data",
    text: "Every listing and deal is badged `Sample data` — the catalogue is fully synthetic, and optional merchant connectors are skipped rather than inventing prices.",
    hue: "#fbbf24",
    glow: "from-amber-500/25 to-orange-500/5",
    iconColor: "text-amber-400",
  },
  {
    icon: BrainCircuit,
    title: "Persistent memory",
    text: "Your budget, usage and requirements carry across turns of a conversation — and never leak between users.",
    hue: "#34d399",
    glow: "from-emerald-500/25 to-teal-500/5",
    iconColor: "text-emerald-400",
  },
  {
    icon: ShieldCheck,
    title: "Backend-owned auth",
    text: "Real Google OAuth + bcrypt passwords + httpOnly JWT. The API validates sessions independently of the UI.",
    hue: "#60a5fa",
    glow: "from-blue-500/25 to-sky-500/5",
    iconColor: "text-blue-400",
  },
];

const PIPELINE = [
  "Understand",
  "Route",
  "Search",
  "Review",
  "Specs",
  "Rank",
  "Advise",
];

/** Brand names present in the labelled sample catalogue. */
const BRANDS = [
  "Aurora",
  "Nimbus",
  "Titan",
  "Scholar",
  "Apple",
  "Samsung",
  "OnePlus",
  "SonicWave",
  "BassPulse",
  "StudioReference",
  "EchoPods",
  "PulseFit",
  "Apex",
  "Vision",
  "Nova",
  "Velocity",
  "Lumina",
];

const STATS = [
  { value: "7", label: "specialist agents", color: "text-cyan-400" },
  { value: "4", label: "ranking factors", color: "text-violet-400" },
  { value: "6", label: "product categories", color: "text-emerald-400" },
  { value: "100%", label: "explainable scores", color: "text-amber-400" },
];

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        {/* Hero — copy left, live glass orb right */}
        <section className="bg-grid relative overflow-hidden">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:py-20 lg:grid-cols-2 lg:gap-8 lg:py-24">
            <div className="text-center lg:text-left">
              <motion.span
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="badge mx-auto inline-flex items-center gap-1.5 lg:mx-0"
              >
                <Sparkles size={12} className="text-accent-2" />
                Autonomous agentic shopping intelligence
              </motion.span>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.55 }}
                className="display mx-auto mt-6 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:mx-0 lg:text-6xl"
              >
                Shop smarter with an AI that{" "}
                <span className="text-gradient">shows its work</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.55 }}
                className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted lg:mx-0"
              >
                ShopMate AI runs a multi-agent research graph over real product
                data — then explains every recommendation factor by factor. No
                black boxes, no invented prices.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.55 }}
                className="mt-9 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
              >
                <Link href="/signup" className="btn-primary flex items-center gap-2">
                  Start researching <ArrowRight size={16} />
                </Link>
                <Link href="/login" className="btn-ghost">
                  Sign in
                </Link>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-4 text-sm text-muted"
              >
                Works fully offline with the labelled sample dataset — no API
                keys required.
              </motion.p>
            </div>

            {/* Glass-framed hero visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="relative mx-auto h-[320px] w-full max-w-xl sm:h-[400px] lg:h-[460px]"
            >
              <div
                className="glass absolute inset-0 overflow-hidden rounded-[2rem]"
                aria-hidden
              >
                <HeroScene />
              </div>
            </motion.div>
          </div>

          {/* Stats ribbon */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="mx-auto grid max-w-4xl grid-cols-2 gap-3 px-4 pb-14 sm:grid-cols-4"
          >
            {STATS.map((s) => (
              <div key={s.label} className="card px-4 py-3 text-center">
                <div className={`display text-2xl font-black ${s.color}`}>
                  {s.value}
                </div>
                <div className="mt-0.5 text-xs text-muted">{s.label}</div>
              </div>
            ))}
          </motion.div>
        </section>

        {/* Brand marquee — the catalogue's naming section */}
        <section
          className="glass-soft border-x-0 py-7"
          aria-label="Brands in the catalogue"
        >
          <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            Brands in the sample catalogue
          </p>
          <div className="marquee-mask relative overflow-hidden">
            <div className="marquee-track gap-3">
              {[...BRANDS, ...BRANDS].map((brand, i) => (
                <span
                  key={`${brand}-${i}`}
                  className="badge whitespace-nowrap px-4 py-2 text-sm"
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-7xl px-4 py-20">
          <h2 className="display text-center text-3xl font-bold">
            Built for <span className="text-gradient">trustworthy decisions</span>
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text, glow, iconColor, hue }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.05, duration: 0.4 }}
                className="card card-hover shine group relative overflow-hidden p-5"
                style={{ borderColor: `color-mix(in srgb, ${hue} 26%, var(--glass-border))` }}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${glow}`}
                  aria-hidden
                />
                <div className="relative">
                  <span
                    className={`inline-flex rounded-xl border border-border bg-surface/70 p-2.5 ${iconColor}`}
                  >
                    <Icon size={22} />
                  </span>
                  <h3 className="display mt-3 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Agent pipeline (scroll reveal) */}
        <section className="glass-soft border-x-0 py-16">
          <div className="mx-auto max-w-6xl px-4 text-center">
            <h2 className="display text-2xl font-bold">
              One query, <span className="text-gradient">seven specialists</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted">
              A conditional router picks the branches your question actually
              needs — and parallel branches run in the same step.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {PIPELINE.map((step, i) => (
                <motion.div
                  key={step}
                  className="pipeline-step card flex items-center gap-2 px-4 py-2.5 text-sm font-medium"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ delay: i * 0.07, duration: 0.45, ease: "easeOut" }}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">
                    {i + 1}
                  </span>
                  {step}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-4xl px-4 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="glass relative overflow-hidden rounded-[2rem] px-6 py-14"
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(70% 120% at 50% 0%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 70%)",
              }}
              aria-hidden
            />
            <div className="relative">
              <h2 className="display text-3xl font-bold">
                Your next purchase,{" "}
                <span className="text-gradient">fully researched</span>
              </h2>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className="btn-primary">
                  Create a free account
                </Link>
                <Link href="/explore" className="btn-ghost">
                  Browse products
                </Link>
                <Link href="/deals" className="btn-ghost">
                  View showcase deals
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </main>
      {/* Site footer comes from the root layout. */}
    </>
  );
}
