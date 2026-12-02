
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import AvatarEditor from "@/components/account/AvatarEditor";

import {
  ArrowLeft,
  UserRound,
  Heart,
  CalendarDays,
  Settings,
  ChevronRight,
  LoaderCircle,
  Save,
  ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const inputClass =
  "w-full min-w-0 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none! ring-0! shadow-none! focus:border-primary";

const cardClass =
  "rounded-3xl border border-border bg-surface p-6 sm:p-8";

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setChecking(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-8 px-5 pb-40 pt-12 sm:px-8">

      {/* Back Button */}

      <Link
        href="/"
        className="flex w-fit items-center gap-2 text-sm text-muted hover:text-primary"
      >
        <ArrowLeft size={18} />
        Back to Muse
      </Link>

      {/* Loading */}

      {checking ? (
        <div className="flex justify-center py-24">
          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />
        </div>
      ) : !user ? (

        /* Guest View */

        <div className={`${cardClass} space-y-5 text-center`}>

          <UserRound
            size={48}
            className="mx-auto text-primary"
          />

          <h1 className="font-display text-3xl font-bold">
            Your profile.
          </h1>

          <p className="text-sm text-muted">
            Sign in to access your Muse profile.
          </p>

          <Link
            href="/account"
            className="inline-block rounded-full bg-primary px-8 py-3 font-semibold text-background"
          >
            Sign in
          </Link>

        </div>

      ) : (

        <ProfileContent key={user.id} user={user} />

      )}

    </main>
  );
}


// PERSONAL PROFILE

function ProfileContent({ user }: { user: User }) {
  const [name, setName] = useState(
    String(user.user_metadata?.full_name || "")
  );

  const [likedCount, setLikedCount] =
    useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const displayName =
    String(user.user_metadata?.full_name || "") ||
    user.email?.split("@")[0] ||
    "Music Lover";

  const memberSince = new Date(
    user.created_at
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // Count liked songs

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadStats() {
      const { count, error } = await supabase
        .from("liked_songs")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("user_id", user.id);

      if (!active) return;

      if (!error) {
        setLikedCount(count ?? 0);
      }
    }

    void loadStats();

    return () => {
      active = false;
    };
  }, [user.id]);


  // Save profile information

  async function saveProfile(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setMessage("");

    if (!name.trim()) {
      setError("Please enter your display name.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: name.trim(),
        },
      });

      if (error) throw error;

      setMessage(
        "Your profile has been updated successfully."
      );

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">

      {/* PROFILE HERO */}

      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#7956aa] to-[#302344] p-8 sm:p-12">

        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />

        <div className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full border border-white/10" />

        <div className="relative flex flex-wrap items-center gap-7">

          {/* Avatar */}

          <AvatarEditor user={user} />

          <div className="min-w-0 flex-1">

            <p className="text-xs font-semibold tracking-widest text-white/70">
              PERSONAL PROFILE
            </p>

            <h1 className="mt-3 break-words font-display text-4xl font-bold text-white sm:text-6xl">
              {displayName}
            </h1>

            <div className="mt-4 flex items-center gap-2 text-sm text-white/70">
              <ShieldCheck size={17} />
              Muse member
            </div>

          </div>

        </div>

      </section>


      {/* PROFILE STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2">

        <Link
          href="/collection"
          className={`${cardClass} transition hover:border-primary`}
        >

          <Heart
            size={26}
            className="mb-5 text-primary"
          />

          <p className="font-display text-4xl font-bold">
            {likedCount === null ? "—" : likedCount}
          </p>

          <p className="mt-2 text-sm text-muted">
            Liked songs
          </p>

        </Link>

        <div className={cardClass}>

          <CalendarDays
            size={26}
            className="mb-5 text-primary"
          />

          <p className="font-display text-2xl font-bold">
            {memberSince}
          </p>

          <p className="mt-2 text-sm text-muted">
            Member since
          </p>

        </div>

      </div>


      {/* PERSONAL INFORMATION */}

      <section className={`${cardClass} space-y-6`}>

        <div className="flex items-center gap-3">

          <UserRound
            size={24}
            className="text-primary"
          />

          <h2 className="font-display text-2xl font-bold">
            Edit your profile
          </h2>

        </div>

        <form
          onSubmit={saveProfile}
          className="space-y-5"
        >

          {/* Name */}

          <div className="space-y-2">

            <label
              htmlFor="display-name"
              className="text-sm font-medium"
            >
              Display name
            </label>

            <input
              id="display-name"
              type="text"
              value={name}
              required
              maxLength={80}
              placeholder="Your display name"
              onChange={(event) =>
                setName(event.target.value)
              }
              className={inputClass}
            />

          </div>


          {/* Email */}

          <div className="space-y-2">

            <label
              htmlFor="profile-email"
              className="text-sm font-medium"
            >
              Email address
            </label>

            <input
              id="profile-email"
              type="email"
              value={user.email || ""}
              readOnly
              className={`${inputClass} opacity-70`}
            />

            <p className="text-xs text-muted">
              {user.email_confirmed_at
                ? "Your email address is verified."
                : "Your email is not verified."}
            </p>

          </div>


          {/* Save Button */}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-semibold text-background transition hover:brightness-110 disabled:opacity-50"
          >

            {saving ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Save size={18} />
            )}

            {saving ? "Saving..." : "Save profile"}

          </button>


          {/* Error Message */}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-400"
            >
              {error}
            </p>
          )}


          {/* Success Message */}

          {message && (
            <p
              role="status"
              className="rounded-xl border border-green-400/20 bg-green-400/5 p-4 text-sm text-green-400"
            >
              {message}
            </p>
          )}

        </form>

      </section>


      {/* SETTINGS LINK */}

      <Link
        href="/settings"
        className={`${cardClass} flex items-center gap-4 transition hover:border-primary`}
      >

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">

          <Settings
            size={25}
            className="text-primary"
          />

        </div>

        <div className="min-w-0 flex-1">

          <h3 className="font-semibold">
            Account settings
          </h3>

          <p className="mt-1 text-sm text-muted">
            Manage your preferences and security.
          </p>

        </div>

        <ChevronRight
          size={20}
          className="text-muted"
        />

      </Link>

    </div>
  );
}
