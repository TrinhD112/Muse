
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import UserAvatar from "@/components/account/UserAvatar";

import {
  AudioWaveform,
  Search,
  Compass,
  Library,
  UserRound,
  Settings,
  LockKeyhole,
  LogOut,
  ChevronDown,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const navigation = [
  { name: "Discover", href: "/" },
  { name: "Explore", href: "/#genres" },
  { name: "Collection", href: "/collection" },
];


const accountLinks = [
  {
    name: "My profile",
    href: "/profile",
    icon: UserRound,
  },
  {
    name: "Your collection",
    href: "/collection",
    icon: Library,
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
  {
    name: "Change password",
    href: "/settings#password",
    icon: LockKeyhole,
  },
];


export function Navbar() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLButtonElement>(null);

  // Monitor authentication
  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setChecking(false);

        if (!session) {
          setMenuOpen(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(event: PointerEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);

        if (menuOpen) {
          avatarRef.current?.focus();
        }
      }
    }

    document.addEventListener("pointerdown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("pointerdown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const fullName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Music Lover";

  // Sign out
  async function handleLogout() {
    setSigningOut(true);
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      if (error) throw error;

      setMenuOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-xl">

      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">

        {/* Muse Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3"
          aria-label="Muse homepage"
        >
          <AudioWaveform
            size={32}
            strokeWidth={2.2}
            className="text-primary"
          />

          <span className="font-display text-3xl font-bold tracking-tight">
            muse.
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="text-sm font-medium text-muted transition hover:text-primary"
            >
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Right Navigation */}
        <div className="flex items-center gap-3 sm:gap-5">

          <Link
            href="/#tracks"
            aria-label="Search music"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-primary"
          >
            <Search size={21} />
          </Link>

          <Link
            href="/#moods"
            aria-label="Explore moods"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-primary sm:flex"
          >
            <Compass size={21} />
          </Link>

          <Link
            href="/#genres"
            className="hidden items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold hover:border-primary hover:text-primary sm:flex"
          >
            <Library size={17} />
            Browse
          </Link>

          {/* Account */}
          <div ref={menuRef} className="relative">

            {checking ? (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface">
                <LoaderCircle
                  size={19}
                  className="animate-spin text-primary"
                />
              </div>
            ) : !user ? (

              /* Guest Account */
              <Link
                href="/account"
                aria-label="Sign in"
                title="Sign in"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-background"
              >
                <UserRound size={21} />
              </Link>

            ) : (

              /* Logged-in Avatar */
              <button
                ref={avatarRef}
                type="button"
                aria-label="Open account menu"
                aria-expanded={menuOpen}
                aria-controls="account-dropdown"
                onClick={() => {
                  setError("");
                  setMenuOpen((previous) => !previous);
                }}
                className="flex items-center gap-2 rounded-full transition hover:opacity-90"
              >
                <UserAvatar
                  user={user}
                  className="h-11 w-11 text-lg"
                />

                <ChevronDown
                  size={16}
                  className={`hidden text-muted transition-transform sm:block ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

            )}

            {/* Account Dropdown */}
            {user && menuOpen && (
              <div
                id="account-dropdown"
                className="absolute right-0 top-full z-[100] mt-4 w-72 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
              >

                {/* User Information */}
                <div className="flex items-center gap-3 border-b border-border p-4">

                  <UserAvatar
                    user={user}
                    className="h-12 w-12 text-lg"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {fullName}
                    </p>

                    <p className="mt-1 truncate text-xs text-muted">
                      {user.email}
                    </p>
                  </div>

                </div>

                {/* Menu Items */}
                <div className="space-y-1 p-2">

                  {accountLinks.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted transition hover:bg-primary/10 hover:text-primary"
                      >
                        <Icon size={19} />

                        <span className="flex-1">
                          {item.name}
                        </span>

                        <ChevronRight size={14} />
                      </Link>
                    );
                  })}

                </div>

                {/* Logout */}
                <div className="border-t border-border p-2">

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={signingOut}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-400 transition hover:bg-red-400/10 disabled:opacity-50"
                  >
                    {signingOut ? (
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />
                    ) : (
                      <LogOut size={19} />
                    )}

                    {signingOut
                      ? "Signing out..."
                      : "Sign out"}
                  </button>

                  {error && (
                    <p
                      role="alert"
                      className="px-3 py-2 text-xs text-red-400"
                    >
                      {error}
                    </p>
                  )}

                </div>

              </div>
            )}

          </div>

        </div>
      </div>

      {/* Mobile Navigation */}
      <nav className="flex items-center justify-center gap-6 border-t border-border px-5 py-3 md:hidden">
        {navigation.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className="text-xs font-medium text-muted hover:text-primary"
          >
            {item.name}
          </Link>
        ))}
      </nav>

    </header>
  );
}

export default Navbar;
