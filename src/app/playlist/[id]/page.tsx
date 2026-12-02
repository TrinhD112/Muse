
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import PlaylistManagement from "@/components/music/PlaylistManagement";

import {
  ArrowLeft,
  ListMusic,
  LockKeyhole,
  Play,
  Pause,
  Trash2,
  LoaderCircle,
  AudioWaveform,
  Music2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { usePlayerStore } from "@/stores/playerStore";
import type { Track } from "@/types/music";

interface Playlist {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

interface PlaylistTrack {
  track_id: string;
  title: string;
  artist: string;
  added_at: string;
}

export default function PlaylistPage() {
  const { id } = useParams<{ id: string }>();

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
    <main className="mx-auto min-h-screen max-w-7xl space-y-8 px-5 pb-40 pt-10 sm:px-8">

      <Link
        href="/collection"
        className="flex w-fit items-center gap-2 text-sm text-muted hover:text-primary"
      >
        <ArrowLeft size={18} />
        Back to collection
      </Link>

      {userId === undefined ? (
        <div className="flex justify-center py-24">
          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />
        </div>
      ) : !userId ? (
        <div className="space-y-5 rounded-3xl border border-border bg-surface p-12 text-center">
          <LockKeyhole
            size={40}
            className="mx-auto text-primary"
          />

          <h1 className="text-2xl font-bold">
            Sign in required.
          </h1>

          <Link
            href="/account"
            className="inline-block rounded-full bg-primary px-7 py-3 font-semibold text-background"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <PlaylistContent
          key={`${userId}:${id}`}
          id={id}
          userId={userId}
        />
      )}

    </main>
  );
}


// PLAYLIST CONTENT

function PlaylistContent({
  id,
  userId,
}: {
  id: string;
  userId: string;
}) {
  const [playlist, setPlaylist] =
    useState<Playlist | null>(null);

  const [tracks, setTracks] =
    useState<PlaylistTrack[]>([]);

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");

  const [busyId, setBusyId] =
    useState<string | null>(null);

  const busy = useRef(false);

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


  // LOAD PLAYLIST AND TRACKS

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadPlaylist() {
      try {
        const {
          data: playlistData,
          error: playlistError,
        } = await supabase
          .from("playlists")
          .select("id, name, description, created_at")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();

        if (playlistError) throw playlistError;

        if (!playlistData) {
          throw new Error(
            "Playlist not found or access denied."
          );
        }

        const items: PlaylistTrack[] = [];
        const pageSize = 100;

        for (
          let offset = 0;
          ;
          offset += pageSize
        ) {
          const {
            data: trackData,
            error: trackError,
          } = await supabase
            .from("playlist_tracks")
            .select(
              "track_id, title, artist, added_at"
            )
            .eq("playlist_id", id)
            .order("added_at", {
              ascending: true,
            })
            .order("track_id")
            .range(
              offset,
              offset + pageSize - 1
            );

          if (!active) return;
          if (trackError) throw trackError;

          items.push(...(trackData ?? []));

          if (
            !trackData ||
            trackData.length < pageSize
          ) {
            break;
          }
        }

        if (active) {
          setPlaylist(playlistData);
          setTracks(items);
        }

      } catch (error) {
        console.error("Playlist error:", error);

        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load this playlist."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPlaylist();

    return () => {
      active = false;
      playController.current?.abort();
    };
  }, [id, userId]);


  // PLAY A SONG

  async function playSong(song: PlaylistTrack) {
    if (busy.current) return;

    setError("");

    if (currentTrack?.id === song.track_id) {
      togglePlay();
      return;
    }

    const controller = new AbortController();
    playController.current = controller;

    busy.current = true;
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
          data.error || "Unable to play this song."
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
        busy.current = false;
        setBusyId(null);
      }
    }
  }


  // REMOVE A SONG FROM THIS PLAYLIST

  async function removeSong(trackId: string) {
    if (busy.current) return;

    busy.current = true;
    setBusyId(trackId);
    setError("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("playlist_tracks")
        .delete()
        .eq("playlist_id", id)
        .eq("track_id", trackId)
        .select("track_id");

      if (error) throw error;

      if (!data?.length) {
        throw new Error(
          "The song could not be removed."
        );
      }

      setTracks((previous) =>
        previous.filter(
          (track) => track.track_id !== trackId
        )
      );

    } catch (error) {
      console.error("Remove track:", error);

      setError(
        "Unable to remove this song."
      );
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }


  // LOADING STATE

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    );
  }


  // ERROR STATE

  if (loadError || !playlist) {
    return (
      <div className="space-y-5 rounded-3xl border border-border bg-surface p-10 text-center">

        <h1 className="text-2xl font-bold">
          Playlist unavailable.
        </h1>

        <p className="text-sm text-muted">
          {loadError || "Playlist not found."}
        </p>

        <Link
          href="/collection"
          className="inline-block rounded-full bg-primary px-7 py-3 font-semibold text-background"
        >
          Back to collection
        </Link>

      </div>
    );
  }


  return (
    <div className="space-y-10">

      {/* PLAYLIST HERO */}

      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#7956aa] to-[#302344] p-8 sm:p-12">

        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />

        <div className="relative flex flex-wrap items-end gap-8">

          {/* PLAYLIST COVER */}

          <div className="relative flex h-40 w-40 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/10 shadow-2xl sm:h-52 sm:w-52">

            <div className="absolute h-3/4 w-3/4 rounded-full border border-white/15" />

            <div className="absolute h-1/2 w-1/2 rounded-full border border-white/15" />

            <ListMusic
              size={75}
              strokeWidth={1.5}
              className="relative text-white/90"
            />

          </div>

          {/* PLAYLIST INFORMATION */}

          <div className="min-w-0 flex-1 space-y-4">

            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-white/70">

              <LockKeyhole size={14} />

              PRIVATE PLAYLIST

            </div>

            <h1 className="break-words font-display text-5xl font-bold text-white sm:text-7xl">
              {playlist.name}
            </h1>

            <p className="whitespace-pre-wrap break-words text-sm text-white/70">
              {playlist.description ||
                "Your personal collection of music."}
            </p>

            <p className="text-sm font-medium text-white/80">
              {tracks.length}{" "}
              {tracks.length === 1
                ? "song"
                : "songs"}
            </p>

          </div>

        </div>

      </section>
      
      {/* PLAYLIST MANAGEMENT */}

        <PlaylistManagement
        playlist={playlist}
        userId={userId}
        onUpdated={(details) => {
            setPlaylist((previous) =>
            previous
                ? {
                    ...previous,
                    ...details,
                }
                : previous
            );
        }}
        />


      {/* TRACK LIST HEADER */}

      <section className="space-y-5">

        <div className="flex items-center justify-between">

          <h2 className="font-display text-2xl font-bold">
            Tracks
          </h2>

          <Link
            href="/#tracks"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:border-primary hover:text-primary"
          >
            Find more music
          </Link>

        </div>


        {/* ACTION ERROR */}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}


        {/* EMPTY PLAYLIST */}

        {tracks.length === 0 ? (

          <div className="space-y-5 rounded-3xl border border-border bg-surface p-12 text-center">

            <Music2
              size={48}
              className="mx-auto text-primary"
            />

            <h3 className="font-display text-2xl font-bold">
              Your playlist is empty.
            </h3>

            <p className="text-sm text-muted">
              Discover songs and add them to this playlist.
            </p>

            <Link
              href="/"
              className="inline-block rounded-full bg-primary px-7 py-3 font-semibold text-background"
            >
              Discover music
            </Link>

          </div>

        ) : (

          <div className="overflow-hidden rounded-3xl border border-border bg-surface/50">

            {tracks.map((song, index) => {
              const active =
                currentTrack?.id === song.track_id &&
                isPlaying;

              return (
                <article
                  key={song.track_id}
                  className="flex items-center gap-4 border-b border-border p-4 transition last:border-b-0 hover:bg-primary/5"
                >

                  {/* TRACK NUMBER */}

                  <span className="hidden w-6 text-xs text-muted sm:block">
                    {String(index + 1).padStart(2, "0")}
                  </span>


                  {/* ARTWORK PLACEHOLDER */}

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/15">

                    <AudioWaveform
                      size={25}
                      className="text-primary"
                    />

                  </div>


                  {/* SONG INFORMATION */}

                  <div className="min-w-0 flex-1">

                    <h3
                      className={`truncate text-sm font-semibold ${
                        active
                          ? "text-primary"
                          : "text-foreground"
                      }`}
                    >
                      {song.title}
                    </h3>

                    <p className="mt-1 truncate text-xs text-muted">
                      {song.artist}
                    </p>

                  </div>


                  {/* REMOVE TRACK BUTTON */}

                  <button
                    type="button"
                    title="Remove from playlist"
                    aria-label={`Remove ${song.title}`}
                    disabled={busyId !== null}
                    onClick={() =>
                      removeSong(song.track_id)
                    }
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-red-400/10 hover:text-red-400 disabled:opacity-50"
                  >

                    <Trash2 size={19} />

                  </button>


                  {/* PLAY BUTTON */}

                  <button
                    type="button"
                    disabled={busyId !== null}
                    aria-label={
                      active ? "Pause" : "Play"
                    }
                    onClick={() =>
                      playSong(song)
                    }
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:scale-105 disabled:opacity-50 ${
                      active
                        ? "bg-accent text-background"
                        : "bg-background hover:bg-primary hover:text-background"
                    }`}
                  >

                    {busyId === song.track_id ? (
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />
                    ) : active ? (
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
