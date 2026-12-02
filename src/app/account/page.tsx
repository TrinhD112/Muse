
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";

import {
  AudioWaveform,
  Mail,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  LoaderCircle,
  ArrowLeft,
  LogOut,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export default function AccountPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [user, setUser] = useState<User | null>(null);

  // Check existing login session
  useEffect(() => {
    const supabase = createClient();
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;

      setUser(data.user);
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) {
          setUser(session?.user ?? null);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Change Login / Register mode
  function changeMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  // Authentication
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (mode === "register") {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }

      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      const supabase = createClient();

      // Register
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
            emailRedirectTo:
              `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        setPassword("");
        setConfirmPassword("");

        if (data.session) {
          setUser(data.user);
        } else {
          setMessage(
            "Check your email to confirm your account."
          );
        }
      }

      // Login
      else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;

        setUser(data.user);
        setPassword("");
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  }

  // Logout
  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setUser(null);
      setMode("login");
      setMessage("You have been signed out.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign out."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
  "w-full min-w-0 border-none bg-transparent py-3 text-sm text-foreground placeholder:text-muted !outline-none !ring-0 !shadow-none focus:!outline-none focus:!ring-0 focus:!shadow-none focus-visible:!outline-none focus-visible:!ring-0";

  const fieldClass =
  "flex items-center gap-3 rounded-xl border border-border bg-background px-4 transition-colors duration-200 focus-within:border-primary";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-16">

      <div className="w-full max-w-md">

        {/* Back to homepage */}
        <Link
          href="/"
          className="mb-8 flex w-fit items-center gap-2 text-sm text-muted hover:text-primary"
        >
          <ArrowLeft size={17} />
          Back to Muse
        </Link>

        {/* Logo */}
        <div className="mb-8 flex items-center justify-center gap-3">
          <AudioWaveform
            size={38}
            className="text-primary"
          />

          <span className="font-display text-4xl font-bold">
            muse.
          </span>
        </div>

        {/* Account Container */}
        <div className="rounded-3xl border border-border bg-surface p-7 shadow-xl sm:p-9">

          {checkingSession ? (
            <div className="flex justify-center py-16">
              <LoaderCircle
                size={30}
                className="animate-spin text-primary"
              />
            </div>
          ) : user ? (

            /* Logged-in Account */

            <div className="space-y-6 text-center">

              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/15">
                <UserRound
                  size={36}
                  className="text-primary"
                />
              </div>

              <div>
                <h1 className="font-display text-3xl font-bold">
                  Welcome, {
                    user.user_metadata?.full_name ||
                    "Music Lover"
                  }.
                </h1>

                <p className="mt-2 break-all text-sm text-muted">
                  {user.email}
                </p>
              </div>

              <Link
                href="/"
                className="block rounded-xl bg-primary py-3 font-semibold text-background hover:brightness-110"
              >
                Explore music
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm hover:bg-background disabled:opacity-50"
              >
                <LogOut size={18} />
                {loading ? "Signing out..." : "Sign out"}
              </button>

            </div>

          ) : (

            /* Authentication Form */

            <>

              {/* Login / Register Tabs */}
              <div className="mb-7 grid grid-cols-2 gap-2 rounded-xl bg-background p-1">

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => changeMode("login")}
                  className={`rounded-lg py-3 text-sm font-medium transition ${
                    mode === "login"
                      ? "bg-primary text-background"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  Sign in
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => changeMode("register")}
                  className={`rounded-lg py-3 text-sm font-medium transition ${
                    mode === "register"
                      ? "bg-primary text-background"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  Create account
                </button>

              </div>

              {/* Heading */}
              <div className="mb-8 text-center">

                <h1 className="font-display text-3xl font-bold">
                  {mode === "login"
                    ? "Welcome back."
                    : "Find your frequency."}
                </h1>

                <p className="mt-2 text-sm text-muted">
                  {mode === "login"
                    ? "Your music. Your world."
                    : "Start your own musical journey."}
                </p>

              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >

                {/* Name */}
                {mode === "register" && (
                  <div className="space-y-2">
                    <label
                      htmlFor="name"
                      className="text-sm font-medium"
                    >
                      Name
                    </label>

                    <div className={fieldClass}>
                      <UserRound
                        size={18}
                        className="shrink-0 text-muted"
                      />

                      <input
                        id="name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your name"
                        value={name}
                        required
                        maxLength={80}
                        onChange={(e) =>
                          setName(e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                {/* Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium"
                  >
                    Email address
                  </label>

                  <div className={fieldClass}>
                    <Mail
                      size={18}
                      className="shrink-0 text-muted"
                    />

                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email"
                      value={email}
                      required
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">

                  <label
                    htmlFor="password"
                    className="text-sm font-medium"
                  >
                    Password
                  </label>

                  <div className={fieldClass}>
                    <Lock
                      size={18}
                      className="shrink-0 text-muted"
                    />

                    <input
                      id="password"
                      type={
                        showPassword ? "text" : "password"
                      }
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      placeholder="Enter your password"
                      value={password}
                      required
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      className={inputClass}
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="text-muted hover:text-primary"
                    >
                      {showPassword
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>

                  </div>
                </div>

                {/* Confirm Password */}
                {mode === "register" && (
                  <div className="space-y-2">

                    <label
                      htmlFor="confirm-password"
                      className="text-sm font-medium"
                    >
                      Confirm password
                    </label>

                    <div className={fieldClass}>
                      <Lock
                        size={18}
                        className="shrink-0 text-muted"
                      />

                      <input
                        id="confirm-password"
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        autoComplete="new-password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        required
                        onChange={(e) =>
                          setConfirmPassword(e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-semibold text-background transition hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? (
                    <LoaderCircle
                      size={20}
                      className="animate-spin"
                    />
                  ) : mode === "login" ? (
                    "Sign in"
                  ) : (
                    "Create account"
                  )}
                </button>

              </form>

            </>
          )}

          {/* Error Message */}
          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          {/* Success Message */}
          {message && (
            <p
              role="status"
              className="mt-5 rounded-xl border border-green-400/20 bg-green-400/5 p-3 text-sm text-green-300"
            >
              {message}
            </p>
          )}

        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Your sound. Your space.
        </p>

      </div>
    </main>
  );
}
