"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Search,
  Tag,
  Settings,
  ShoppingCart,
  Sparkles,
  Sun,
  WifiOff,
  Loader2,
  X,
  Bookmark,
  Bell,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useBasket } from "@/context/BasketContext";
import { useTheme } from "@/context/ThemeContext";
import { useConnectionStatus } from "@/hooks/useConnectionStatus";

/**
 * Floating Liquid Glass navigation.
 *
 * Desktop: a detached glass slab pinned to the left edge (one hue per
 * section pill, Settings pinned to the bottom). Body gets `padding-left`
 * on lg+ (see globals.css) so content and the footer clear the panel.
 * Mobile: a floating glass top bar that opens a full-height glass drawer.
 */
const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, hue: "#818cf8" },
  { href: "/chat", label: "Research", icon: MessageSquare, hue: "#22d3ee" },
  { href: "/explore", label: "Explore", icon: Search, hue: "#34d399" },
  { href: "/deals", label: "Live deals", icon: Tag, hue: "#fbbf24" },
  { href: "/compare", label: "Compare", icon: Scale, hue: "#f472b6" },
  { href: "/basket", label: "Basket", icon: ShoppingCart, hue: "#2dd4bf" },
  { href: "/saved", label: "Saved", icon: Bookmark, hue: "#a78bfa" },
  { href: "/watchlist", label: "Watchlist", icon: Bell, hue: "#fb923c" },
  { href: "/history", label: "History", icon: History, hue: "#60a5fa" },
];

const RIBBON =
  "linear-gradient(90deg, #4f8cff, #22d3ee, #a78bfa, #f472b6, #fbbf24, #34d399)";

function StatusPill() {
  const status = useConnectionStatus();
  const label =
    status === "online" ? "Online" : status === "offline" ? "Offline" : "Checking…";
  const color =
    status === "online" ? "text-success" : status === "offline" ? "text-danger" : "text-muted";
  const dotBg =
    status === "online" ? "bg-success" : status === "offline" ? "bg-danger" : "bg-muted";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/70 px-2.5 py-1 text-xs font-medium ${color}`}
      data-testid="connection-status"
      data-status={status}
      title={
        status === "online"
          ? "Backend reachable"
          : status === "offline"
            ? "No connection to the backend"
            : "Checking backend…"
      }
    >
      {status === "checking" ? (
        <Loader2 size={12} className="animate-spin" />
      ) : status === "offline" ? (
        <WifiOff size={12} />
      ) : (
        <span className={`status-dot ${dotBg} text-current`} />
      )}
      {label}
    </span>
  );
}

function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "light" ? "Switch to night mode" : "Switch to day mode"}
      data-testid="theme-toggle"
      className="btn-icon"
    >
      {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
    </button>
  );
}

function Brand() {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-2.5 font-bold">
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-accent via-accent-2 to-[#a78bfa] text-[#04101f] shadow-[0_8px_18px_-8px_var(--accent)]">
        <Sparkles size={17} />
      </span>
      <span className="display text-gradient text-lg">ShopMate AI</span>
    </Link>
  );
}

/** Vertical list of section pills (used by sidebar + mobile drawer). */
function NavPills({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { count } = useBasket();
  return (
    <>
      {LINKS.map(({ href, label, icon: Icon, hue }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className="nav-pill"
            style={{ "--nav-hue": hue } as CSSProperties}
            data-active={active}
          >
            <Icon size={15} />
            <span className="nav-pill-dot h-1.5 w-1.5 rounded-full bg-transparent" />
            {label}
            {href === "/basket" && count > 0 && (
              <span
                className="ml-auto rounded-full bg-accent px-1.5 py-px text-[10px] font-bold text-[#04101f]"
                data-testid="basket-count"
                aria-label={`${count} items in basket`}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

/** Status + theme + auth controls (sidebar / drawer bottom block). */
function ControlsBlock({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <StatusPill />
        <ThemeToggleButton />
      </div>

      {user ? (
        <div className="flex flex-col gap-2">
          <span className="truncate text-sm text-muted" data-testid="user-email">
            {user.full_name}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost flex items-center justify-center gap-1.5 text-sm"
            data-testid="logout-button"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Link href="/login" onClick={onNavigate} className="btn-ghost block text-center text-sm">
            Sign in
          </Link>
          <Link href="/signup" onClick={onNavigate} className="btn-primary block text-center text-sm">
            Get started
          </Link>
        </div>
      )}

      {/* Settings — pinned to the bottom-left corner of the nav. */}
      <Link
        href="/settings"
        onClick={onNavigate}
        className="nav-pill mt-1 border-t border-border pt-3"
        style={{ "--nav-hue": "#94a3b8" } as CSSProperties}
        data-active={pathname.startsWith("/settings")}
        data-testid="nav-settings"
      >
        <Settings size={15} />
        <span className="nav-pill-dot h-1.5 w-1.5 rounded-full bg-transparent" />
        Settings
      </Link>
    </>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* ------------------------------------------------- desktop sidebar */}
      <aside
        className="glass-strong fixed inset-y-4 left-4 z-40 hidden w-60 flex-col overflow-hidden rounded-[1.6rem] lg:flex"
        data-testid="sidebar"
      >
        <div className="h-1 w-full shrink-0" style={{ background: RIBBON }} aria-hidden />
        <div className="px-4 pb-3 pt-5">
          <Brand />
        </div>

        <nav
          aria-label="Primary"
          className="scroll-thin flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2"
          data-testid="desktop-nav"
        >
          <NavPills />
        </nav>

        <div className="flex shrink-0 flex-col gap-3 border-t border-border p-3">
          <ControlsBlock />
        </div>
      </aside>

      {/* --------------------------------------------------- mobile topbar */}
      <header className="glass-strong sticky top-3 z-40 mx-3 mt-3 rounded-2xl lg:hidden">
        <div
          className="h-1 w-full rounded-t-2xl"
          style={{ background: RIBBON }}
          aria-hidden
        />
        <div className="flex h-14 items-center justify-between px-4">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setOpen((v) => !v)}
              className="btn-icon"
              data-testid="menu-toggle"
            >
              <Menu size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------- mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm lg:hidden"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.nav
              aria-label="Primary mobile"
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -30, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="glass-strong fixed inset-y-3 left-3 z-50 flex w-72 max-w-[85vw] flex-col overflow-hidden rounded-3xl lg:hidden"
              data-testid="mobile-nav"
            >
              <div className="h-1 w-full shrink-0" style={{ background: RIBBON }} aria-hidden />
              <div className="flex items-center justify-between px-4 pb-3 pt-5">
                <Brand />
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="btn-icon"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="scroll-thin flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
                <NavPills onNavigate={() => setOpen(false)} />
              </div>

              <div className="flex shrink-0 flex-col gap-3 border-t border-border p-3">
                <ControlsBlock onNavigate={() => setOpen(false)} />
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
