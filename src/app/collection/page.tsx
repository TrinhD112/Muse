
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import {
  Heart,
  Play,
  Pause,
  AudioWaveform,
  LoaderCircle,
  ArrowLeft,
  Library,
  ListMusic,
  LogIn,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { usePlayerStore } from "@/stores/playerStore";
import type { Track } from "@/types/music";

interface LikedSong {
  track_id: string;
  title: string;
  artist: string;
  created_at: string;
}

export default function CollectionPage() {
  const [userId, setUserId] =
    useState<string | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserId(session?.user.id ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-7xl space-y-10 px-5 pb-40 pt-10 sm:px-8">

      {/* Back to Homepage */}
      <Link
        href="/"
        className="flex w-fit items-center gap-2 text-sm text-muted hover:text-primary"
      >
        <ArrowLeft size={18} />
        Back to Muse
      </Link>

      {/* Page Heading */}
      <section>
        <p className="mb-3 text-xs font-semibold tracking-widest text-primary">
          YOUR PERSONAL SPACE
        </p>

        <h1 className="font-display text-5xl font-bold sm:text-6xl">
          Your collection.
        </h1>

        <p className="mt-4 text-sm text-muted">
          Keep the sounds that feel like you.
        </p>
      </section>

      {userId === undefined ? (
        <div className="flex justify-center py-20">
          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />
        </div>
      ) : userId === null ? (
        <div className="space-y-5 rounded-3xl border border-border bg-surface p-12 text-center">
          <Library
            size={48}
            className="mx-auto text-primary"
          />

          <h2 className="font-display text-2xl font-bold">
            Make Muse yours.
          </h2>

          <p className="text-sm text-muted">
            Sign in to access your favorite songs
            and personal playlists.
          </p>

          <Link
            href="/account"
            className="mx-auto flex w-fit items-center gap-2 rounded-full bg-primary px-8 py-3 font-semibold text-background"
          >
            <LogIn size={18} />
            Sign in
          </Link>
        </div>
      ) : (
        <PersonalLibrary
          key={userId}
          userId={userId}
        />
      )}
    </main>
  );
}

function PersonalLibrary({
  userId,
}: {
  userId: string;
}) {
  const [songs, setSongs] = useState<LikedSong[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] =
    useState<string | null>(null);

  const playController =
    useRef<AbortController | null>(null);

  const currentTrack =
    usePlayerStore((s) => s.currentTrack);

  const isPlaying =
    usePlayerStore((s) => s.isPlaying);

  const playTrack =
    usePlayerStore((s) => s.playTrack);

  const togglePlay =
    usePlayerStore((s) => s.togglePlay);

  // Load personal liked songs
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function loadSongs() {
      try {
        const allSongs: LikedSong[] = [];
        const pageSize = 500;

        for (
          let offset = 0;
          ;
          offset += pageSize
        ) {
          const { data, error } = await supabase
            .from("liked_songs")
            .select(
              "track_id, title, artist, created_at"
            )
            .eq("user_id", userId)
            .order("created_at", {
              ascending: false,
            })
            .order("track_id")
            .range(
              offset,
              offset + pageSize - 1
            );

          if (cancelled) return;
          if (error) throw error;

          allSongs.push(...(data ?? []));

          if (
            !data ||
            data.length < pageSize
          ) {
            break;
          }
        }

        if (!cancelled) {
          setSongs(allSongs);
        }
      } catch {
        if (!cancelled) {
          setError(
            "Unable to load your collection."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSongs();

    return () => {
      cancelled = true;
      playController.current?.abort();
    };
  }, [userId]);

  // Remove a liked song
  async function removeSong(trackId: string) {
    if (busyId) return;

    setBusyId(trackId);
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("liked_songs")
        .delete()
        .eq("user_id", userId)
        .eq("track_id", trackId);

      if (error) throw error;

      setSongs((previous) =>
        previous.filter(
          (song) => song.track_id !== trackId
        )
      );
    } catch {
      setError("Unable to remove this song.");
    } finally {
      setBusyId(null);
    }
  }

  // Play a saved song
  async function playSong(song: LikedSong) {
    if (busyId) return;

    setError("");

    if (currentTrack?.id === song.track_id) {
      togglePlay();
      return;
    }

    const controller = new AbortController();
    playController.current = controller;

    setBusyId(song.track_id);

    try {
      const response = await fetch(
        `/api/music/audius/track?id=${encodeURIComponent(song.track_id)}`,
        {
          signal: controller.signal,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.track) {
        throw new Error(
          data.error || "Track unavailable."
        );
      }

      if (controller.signal.aborted) return;

      const track: Track = data.track;

      playTrack(track, [track]);

    } catch (error) {
      if (!controller.signal.aborted) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to play this song."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusyId(null);
      }
    }
  }

  return (
    <div className="space-y-10">

      {/* Collection Cards */}
      <div className="grid gap-4 sm:grid-cols-2">

        <a
          href="#liked-songs"
          className="group relative overflow-hidden rounded-3xl bg-linear-to-br from-[#7956aa] to-[#302344] p-7"
        >
          <Heart
            size={110}
            className="absolute -bottom-5 -right-3 rotate-12 text-white/10"
          />

          <Heart
            size={36}
            className="mb-8 text-white"
            fill="currentColor"
          />

          <h2 className="font-display text-3xl font-bold text-white">
            Liked Songs
          </h2>

          <p className="mt-2 text-sm text-white/70">
            {songs.length} saved tracks
          </p>
        </a>

        <div className="rounded-3xl border border-border bg-surface p-7">
          <ListMusic
            size={36}
            className="mb-8 text-primary"
          />

          <h2 className="font-display text-3xl font-bold">
            Your Playlists
          </h2>

          <p className="mt-2 text-sm text-muted">
            Coming soon
          </p>
        </div>

      </div>

      {/* Liked Songs */}
      <section
        id="liked-songs"
        className="scroll-mt-28 space-y-5"
      >
        <div className="flex items-center gap-3">
          <Heart
            size={24}
            className="text-primary"
          />

          <h2 className="font-display text-3xl font-bold">
            Liked songs
          </h2>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/20 p-4 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {loading && (
          <div className="flex justify-center py-20">
            <LoaderCircle
              size={30}
              className="animate-spin text-primary"
            />
          </div>
        )}

        {!loading &&
          !error &&
          songs.length === 0 && (
            <div className="space-y-5 rounded-3xl border border-border p-12 text-center">

              <Heart
                size={45}
                className="mx-auto text-muted"
              />

              <h3 className="font-display text-2xl font-bold">
                Nothing saved yet.
              </h3>

              <p className="text-sm text-muted">
                Like songs to build your personal collection.
              </p>

              <Link
                href="/#tracks"
                className="inline-block rounded-full bg-primary px-7 py-3 font-semibold text-background"
              >
                Discover music
              </Link>

            </div>
          )}

        {songs.length > 0 && (
          <div className="overflow-hidden rounded-3xl border border-border bg-surface/50">

            {songs.map((song, index) => {
              const active =
                currentTrack?.id === song.track_id &&
                isPlaying;

              return (
                <article
                  key={song.track_id}
                  className="flex items-center gap-4 border-b border-border p-4 last:border-b-0 hover:bg-surface-hover"
                >
                  <span className="hidden w-6 text-xs text-muted sm:block">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/15">
                    <AudioWaveform
                      size={25}
                      className="text-primary"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">
                      {song.title}
                    </h3>

                    <p className="mt-1 truncate text-xs text-muted">
                      {song.artist}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId !== null}
                    aria-label={`Remove ${song.title}`}
                    onClick={() =>
                      removeSong(song.track_id)
                    }
                    className="flex h-10 w-10 shrink-0 items-center justify-center text-primary hover:scale-110 disabled:opacity-50"
                  >
                    <Heart
                      size={21}
                      fill="currentColor"
                    />
                  </button>

                  <button
                    type="button"
                    disabled={busyId !== null}
                    aria-label={
                      active ? "Pause" : "Play"
                    }
                    onClick={() => playSong(song)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background hover:bg-primary hover:text-background disabled:opacity-50"
                  >
                    {active ? (
                      <Pause
                        size={19}
                        fill="currentColor"
                      />
                    ) : (
                      <Play
                        size={19}
                        fill="currentColor"
                      />
                    )}
                  </button>

                </article>
              );
            })}

          </div>
        )}
      </section>
    </div>
  );
}
