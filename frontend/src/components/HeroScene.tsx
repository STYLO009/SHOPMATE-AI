"use client";

/**
 * Hero visual — a "liquid glass" prism orb.
 *
 * Pure DOM + CSS: a slowly rotating conic gradient sealed inside a
 * specular-lit sphere, a dashed orbit ring and four floating glass chips.
 *
 * This replaces the previous Three.js scene on purpose: the brief calls
 * for no unnecessary WebGL, and a canvas here cost ~1 MB of bundle plus a
 * per-frame render pass for what is decorative motion. Everything below is
 * compositor-only (transform) and honours `prefers-reduced-motion` through
 * the global reduced-motion rule in globals.css.
 */

import {
  GitCompareArrows,
  Search,
  Sparkles,
  Tag,
} from "lucide-react";

const CHIPS = [
  { icon: Search, left: "4%", top: "16%", delay: "0s", hue: "#22d3ee" },
  { icon: GitCompareArrows, right: "2%", top: "26%", delay: "1.4s", hue: "#f472b6" },
  { icon: Tag, left: "10%", bottom: "14%", delay: "2.6s", hue: "#fbbf24" },
  { icon: Sparkles, right: "8%", bottom: "10%", delay: "3.8s", hue: "#a78bfa" },
];

export default function HeroScene() {
  return (
    <div
      className="relative h-full w-full"
      data-testid="hero-scene"
      aria-hidden="true"
    >
      {/* Ambient halo behind the orb */}
      <div
        className="absolute inset-[-14%] rounded-full opacity-70"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--accent) 42%, transparent) 0%, transparent 62%)",
        }}
      />

      {/* Orbit ring */}
      <div
        className="absolute left-1/2 top-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          border: "1px dashed color-mix(in srgb, var(--accent-2) 55%, transparent)",
          animation: "spin-slow 48s linear infinite",
        }}
      />
      <div
        className="absolute left-1/2 top-1/2 h-[68%] w-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          border: "1px solid color-mix(in srgb, var(--glass-edge) 45%, transparent)",
          animation: "spin-slow 64s linear infinite reverse",
        }}
      />

      {/* The sphere */}
      <div className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2">
        <div
          className="absolute inset-0 overflow-hidden rounded-full"
          style={{
            boxShadow:
              "0 40px 90px -40px color-mix(in srgb, var(--accent) 85%, transparent), inset 0 -18px 46px -14px rgba(2,6,23,.75), inset 0 14px 34px -12px rgba(255,255,255,.55)",
          }}
        >
          {/* rotating colour body */}
          <div
            className="absolute"
            style={{
              inset: "-25%",
              borderRadius: "50%",
              background:
                "conic-gradient(from 200deg, var(--accent), var(--accent-2), #a78bfa, #f472b6, var(--accent))",
              animation: "spin-slow 30s linear infinite",
              filter: "saturate(125%)",
            }}
          />
          {/* static specular + refraction highlights (keep the light fixed) */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at 30% 24%, rgba(255,255,255,.92) 0%, rgba(255,255,255,.28) 14%, transparent 42%), radial-gradient(circle at 74% 82%, rgba(255,255,255,.32) 0%, transparent 36%)",
            }}
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "linear-gradient(155deg, rgba(255,255,255,.35) 0%, transparent 34%, transparent 66%, rgba(2,6,23,.45) 100%)",
            }}
          />
        </div>

        {/* Inner glass core — a second, smaller sphere for depth */}
        <div
          className="absolute h-[46%] w-[46%] rounded-full"
          style={{
            left: "50%",
            top: "50%",
            background:
              "radial-gradient(circle at 36% 30%, rgba(255,255,255,.8), rgba(255,255,255,.14) 38%, transparent 70%)",
            boxShadow: "inset 0 -8px 20px -8px rgba(2,6,23,.6)",
            animation: "orb-breathe 7s ease-in-out infinite",
          }}
        />
      </div>

      {/* Floating glass chips */}
      {CHIPS.map(({ delay, hue, ...pos }, i) => {
        const Icon = pos.icon;
        const place = {
          left: pos.left,
          right: pos.right,
          top: pos.top,
          bottom: pos.bottom,
        };
        return (
          <div
            key={i}
            className="glass absolute flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{
              ...place,
              color: hue,
              animation: `orb-float 7s ease-in-out ${delay} infinite`,
              boxShadow: `0 18px 34px -18px rgba(2,6,23,.8), inset 0 1px 0 var(--glass-edge), 0 0 0 1px color-mix(in srgb, ${hue} 30%, transparent)`,
            }}
          >
            <Icon size={18} />
          </div>
        );
      })}
    </div>
  );
}
