
"use client";

import { useEffect, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";

import {
  ArrowLeft,
  UserRound,
  Settings,
  ShieldCheck,
  LockKeyhole,
  Globe,
  Headphones,
  Library,
  Monitor,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Info,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import {
  useMusePreference,
} from "@/components/layout/MusePreferences";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none! ring-0! shadow-none! focus:border-primary";

const actionClass =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary";


// SETTINGS SECTION

function SettingSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5 border-b border-border pb-9">

      <div className="flex items-center gap-3">
        <div className="text-primary">
          {icon}
        </div>

        <h2 className="font-display text-xl font-bold">
          {title}
        </h2>
      </div>

      <div className="space-y-5">
        {children}
      </div>

    </section>
  );
}


// SETTINGS ROW

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">
          {title}
        </p>

        {description && (
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>

      <div className="shrink-0">
        {children}
      </div>

    </div>
  );
}


// TOGGLE SWITCH

function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange?: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
        checked
          ? "bg-primary"
          : "bg-[#51465f]"
      }`}
    >
      <span
        className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
          checked
            ? "translate-x-5"
            : "translate-x-0"
        }`}
      />
    </button>
  );
}


// COMING SOON LABEL

function ComingSoon() {
  return (
    <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted">
      Coming soon
    </span>
  );
}


// MAIN SETTINGS PAGE

export default function SettingsPage() {
  const [user, setUser] =
    useState<User | null>(null);

  const [checking, setChecking] =
    useState(true);

  const [compact, setCompact] =
    useMusePreference("compact");

  const [motion, setMotion] =
    useMusePreference("motion");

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

  useEffect(() => {
    if (
      user &&
      window.location.hash === "#password"
    ) {
      document
        .getElementById("password")
        ?.scrollIntoView();
    }
  }, [user]);

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-10 px-5 pb-40 pt-12 sm:px-8">

      {/* BACK BUTTON */}

      <Link
        href="/"
        className="flex w-fit items-center gap-2 text-sm text-muted hover:text-primary"
      >
        <ArrowLeft size={18} />
        Back to Muse
      </Link>


      {/* PAGE HEADER */}

      <div className="space-y-4">

        <p className="text-xs font-semibold tracking-widest text-primary">
          MAKE MUSE YOURS
        </p>

        <div className="flex items-center gap-4">
          <Settings
            size={38}
            className="text-primary"
          />

          <h1 className="font-display text-5xl font-bold sm:text-6xl">
            Settings.
          </h1>
        </div>

        <p className="text-sm text-muted">
          Personalize your listening experience.
        </p>

      </div>


      {/* ACCOUNT */}

      <SettingSection
        title="Account"
        icon={<UserRound size={23} />}
      >

        {checking ? (
          <LoaderCircle
            size={24}
            className="animate-spin text-primary"
          />
        ) : user ? (

          <>
            <SettingRow
              title="Personal information"
              description="Manage your name and profile information."
            >
              <Link
                href="/profile"
                className={actionClass}
              >
                Edit profile
                <ChevronRight size={16} />
              </Link>
            </SettingRow>

            <SettingRow
              title="Email address"
              description={user.email || ""}
            >
              <span className="text-xs text-muted">
                {user.email_confirmed_at
                  ? "Verified"
                  : "Not verified"}
              </span>
            </SettingRow>

            <SettingRow
              title="Account security"
              description="Update your account password."
            >
              <a
                href="#password"
                className={actionClass}
              >
                Change password
              </a>
            </SettingRow>
          </>

        ) : (

          <SettingRow
            title="Muse account"
            description="Sign in to manage your account."
          >
            <Link
              href="/account"
              className={actionClass}
            >
              Sign in
            </Link>
          </SettingRow>

        )}

      </SettingSection>


      {/* LANGUAGE */}

      <SettingSection
        title="Language"
        icon={<Globe size={23} />}
      >

        <SettingRow
          title="Application language"
          description="Vietnamese language support is coming soon."
        >
          <select
            aria-label="Application language"
            defaultValue="en"
            disabled
            className="w-44 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground disabled:opacity-70"
          >
            <option value="en">
              English
            </option>

            <option value="vi">
              Vietnamese
            </option>
          </select>
        </SettingRow>

      </SettingSection>


      {/* PLAYBACK */}

      <SettingSection
        title="Playback"
        icon={<Headphones size={23} />}
      >

        <SettingRow
          title="Autoplay"
          description="Continue listening to recommended music when your queue ends."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Explicit content"
          description="Control whether explicit music can be played."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Crossfade"
          description="Create smooth transitions between songs."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Normalize volume"
          description="Keep playback volume consistent between tracks."
        >
          <ComingSoon />
        </SettingRow>

      </SettingSection>


      {/* AUDIO QUALITY */}

      <SettingSection
        title="Audio quality"
        icon={<Headphones size={23} />}
      >

        <div className="flex items-start gap-2 text-xs text-muted">
          <Info size={16} className="shrink-0" />

          Audio quality currently depends on
          the music provider.
        </div>

        <SettingRow
          title="Streaming quality"
          description="Audio is streamed using the available provider format."
        >
          <select
            aria-label="Streaming quality"
            disabled
            defaultValue="default"
            className="w-44 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground disabled:opacity-70"
          >
            <option value="default">
              Provider default
            </option>
          </select>
        </SettingRow>

        <SettingRow
          title="Download quality"
          description="Manage the quality of offline music."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Auto adjust quality"
          description="Adapt audio quality to your network connection."
        >
          <ComingSoon />
        </SettingRow>

      </SettingSection>


      {/* YOUR LIBRARY */}

      <SettingSection
        title="Your library"
        icon={<Library size={23} />}
      >

        <SettingRow
          title="Use compact library layout"
          description="Reduce track spacing and display more songs on your screen."
        >
          <Toggle
            label="Compact library layout"
            checked={compact}
            onChange={setCompact}
          />
        </SettingRow>

        <SettingRow
          title="Show local files"
          description="Access music stored on your device."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Import music from other apps"
          description="Bring your existing playlists into Muse."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Personal collection"
          description="Access your saved and favorite songs."
        >
          <Link
            href="/collection"
            className={actionClass}
          >
            Open library
          </Link>
        </SettingRow>

      </SettingSection>


      {/* DISPLAY */}

      <SettingSection
        title="Display"
        icon={<Monitor size={23} />}
      >

        <SettingRow
          title="Reduce animations"
          description="Minimize interface animations and visual transitions."
        >
          <Toggle
            label="Reduce animations"
            checked={motion}
            onChange={setMotion}
          />
        </SettingRow>

        <SettingRow
          title="Show now-playing panel"
          description="Display additional information about the current song."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Keyboard shortcuts"
          description="Control your music using keyboard commands."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="Appearance"
          description="Muse Midnight is the current application theme."
        >
          <div className="flex items-center gap-2 text-sm text-muted">

            <span className="h-4 w-4 rounded-full border border-border bg-[#15121e]" />

            Midnight
          </div>
        </SettingRow>

      </SettingSection>


      {/* NOTIFICATIONS */}

      <SettingSection
        title="Notifications"
        icon={<Bell size={23} />}
      >

        <SettingRow
          title="Track change notifications"
          description="Receive browser notifications when the current song changes."
        >
          <ComingSoon />
        </SettingRow>

        <SettingRow
          title="New music announcements"
          description="Receive updates about new music and releases."
        >
          <ComingSoon />
        </SettingRow>

      </SettingSection>


      {/* PASSWORD AND SECURITY */}

      <section
        id="password"
        className="scroll-mt-28"
      >

        <SettingSection
          title="Privacy & security"
          icon={<ShieldCheck size={23} />}
        >

          <SettingRow
            title="Personal library"
            description="Your liked songs are protected by account-specific database permissions."
          >
            <LockKeyhole
              size={20}
              className="text-primary"
            />
          </SettingRow>

          {user ? (
            <PasswordForm key={user.id} />
          ) : (
            <p className="text-sm text-muted">
              Sign in to change your password.
            </p>
          )}

        </SettingSection>

      </section>


      {/* ABOUT MUSE */}

      <SettingSection
        title="About Muse"
        icon={<Info size={23} />}
      >

        <SettingRow title="Application version">
          <span className="text-sm text-muted">
            0.1.0
          </span>
        </SettingRow>

        <SettingRow title="Music provider">
          <a
            href="https://audius.co"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline"
          >
            Audius
          </a>
        </SettingRow>

        <SettingRow title="Interface theme">
          <span className="text-sm text-muted">
            Muse Midnight
          </span>
        </SettingRow>

      </SettingSection>

      <p className="text-center text-xs text-muted">
        Display preferences are saved on this browser.
      </p>

      <footer className="py-8 text-center">
        <p className="font-display text-2xl font-bold">
          muse.
        </p>

        <p className="mt-2 text-xs text-muted">
          Find your frequency.
        </p>
      </footer>

    </main>
  );
}


// CHANGE PASSWORD FORM

function PasswordForm() {
  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  async function updatePassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setError(
        "Choose a different password."
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error } =
        await supabase.auth.updateUser({
          current_password: currentPassword,
          password: newPassword,
        });

      if (error) throw error;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setMessage(
        "Your password has been updated."
      );

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={updatePassword}
      className="mt-6 max-w-xl space-y-5 rounded-2xl border border-border bg-surface p-6"
    >

      <h3 className="font-display text-lg font-bold">
        Change password
      </h3>

      {[
        {
          id: "current-password",
          label: "Current password",
          value: currentPassword,
          setter: setCurrentPassword,
          autocomplete: "current-password",
        },
        {
          id: "new-password",
          label: "New password",
          value: newPassword,
          setter: setNewPassword,
          autocomplete: "new-password",
        },
        {
          id: "confirm-password",
          label: "Confirm new password",
          value: confirmPassword,
          setter: setConfirmPassword,
          autocomplete: "new-password",
        },
      ].map((field) => (

        <div
          key={field.id}
          className="space-y-2"
        >

          <label
            htmlFor={field.id}
            className="text-sm text-muted"
          >
            {field.label}
          </label>

          <input
            id={field.id}
            type={showPassword ? "text" : "password"}
            autoComplete={field.autocomplete}
            value={field.value}
            required
            onChange={(event) =>
              field.setter(event.target.value)
            }
            className={inputClass}
          />

        </div>

      ))}

      <button
        type="button"
        onClick={() =>
          setShowPassword(!showPassword)
        }
        className="flex items-center gap-2 text-xs text-muted hover:text-primary"
      >
        {showPassword
          ? <EyeOff size={16} />
          : <Eye size={16} />}

        {showPassword
          ? "Hide passwords"
          : "Show passwords"}
      </button>

      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-background hover:brightness-110 disabled:opacity-50"
      >
        {loading && (
          <LoaderCircle
            size={17}
            className="animate-spin"
          />
        )}

        Update password
      </button>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-400"
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="text-sm text-green-400"
        >
          {message}
        </p>
      )}

    </form>
  );
}
