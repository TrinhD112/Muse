
"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  Ellipsis,
  ListPlus,
  ListMusic,
  Plus,
  Check,
  X,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import type { Track } from "@/types/music";

interface Playlist {
  id: string;
  name: string;
  description: string;
}

export default function TrackActions({
  track,
}: {
  track: Track;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);

  const [userId, setUserId] =
    useState<string | null>(null);

  const [playlists, setPlaylists] =
    useState<Playlist[]>([]);

  const [addedIds, setAddedIds] =
    useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(false);

  const [addingId, setAddingId] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");


  // LOAD USER PLAYLISTS

  async function openPlaylists() {
    if (busy.current) return;

    busy.current = true;

    setError("");
    setMessage("");
    setPlaylists([]);
    setUserId(null);
    setAddedIds(new Set());
    setLoading(true);

    dialogRef.current?.showModal();

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!user) {
        if (
          authError &&
          authError.name !== "AuthSessionMissingError"
        ) {
          throw authError;
        }

        return;
      }

      if (authError) throw authError;

      setUserId(user.id);

      const items: Playlist[] = [];
      const pageSize = 100;

      for (
        let offset = 0;
        ;
        offset += pageSize
      ) {
        const { data, error } = await supabase
          .from("playlists")
          .select("id, name, description")
          .eq("user_id", user.id)
          .order("created_at", {
            ascending: false,
          })
          .order("id")
          .range(offset, offset + pageSize - 1);

        if (error) throw error;

        items.push(...(data ?? []));

        if (!data || data.length < pageSize) {
          break;
        }
      }

      const existing = new Set<string>();

      // Find playlists that already contain this track

      for (
        let offset = 0;
        ;
        offset += pageSize
      ) {
        const { data, error } = await supabase
          .from("playlist_tracks")
          .select("playlist_id")
          .eq("track_id", track.id)
          .order("playlist_id")
          .range(offset, offset + pageSize - 1);

        if (error) throw error;

        for (const row of data ?? []) {
          existing.add(row.playlist_id);
        }

        if (!data || data.length < pageSize) {
          break;
        }
      }

      setPlaylists(items);
      setAddedIds(existing);

    } catch (error) {
      console.error("Load playlists:", error);

      setError(
        "Unable to load your playlists. Please try again."
      );
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }


  // ADD TRACK TO PLAYLIST

  async function addToPlaylist(
    playlist: Playlist
  ) {
    if (
      busy.current ||
      !userId ||
      addedIds.has(playlist.id)
    ) {
      return;
    }

    busy.current = true;

    setAddingId(playlist.id);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || user?.id !== userId) {
        throw new Error(
          "Your session has changed. Please sign in again."
        );
      }

      const { error } = await supabase
        .from("playlist_tracks")
        .insert({
          playlist_id: playlist.id,
          track_id: track.id,
          title: track.title,
          artist: track.artist,
        });

      if (error && error.code !== "23505") {
        throw error;
      }

      setAddedIds((previous) => {
        const updated = new Set(previous);
        updated.add(playlist.id);
        return updated;
      });

      setMessage(
        error?.code === "23505"
          ? `Already in ${playlist.name}.`
          : `Added to ${playlist.name}.`
      );

    } catch (error) {
      console.error("Add to playlist:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to add this song. Please try again."
      );
    } finally {
      setAddingId(null);
      busy.current = false;
    }
  }


  // CLOSE DIALOG

  function closeDialog() {
    if (busy.current) return;
    dialogRef.current?.close();
  }


  return (
    <>
      {/* THREE DOTS BUTTON */}

      <button
        type="button"
        aria-label={`Add ${track.title} to playlist`}
        title="Add to playlist"
        onClick={(event) => {
          event.stopPropagation();
          void openPlaylists();
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-primary/10 hover:text-primary"
      >
        <Ellipsis size={23} />
      </button>


      {/* PLAYLIST DIALOG */}

      <dialog
        ref={dialogRef}
        aria-label="Add to playlist"
        onClick={(event) => event.stopPropagation()}
        onCancel={(event) => {
          if (busy.current) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border bg-surface p-6 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >

        {/* HEADER */}

        <div className="mb-6 flex items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <ListPlus
              size={25}
              className="text-primary"
            />

            <h2 className="font-display text-xl font-bold">
              Add to playlist
            </h2>

          </div>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={loading || addingId !== null}
            onClick={closeDialog}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-muted hover:text-primary disabled:opacity-50"
          >
            <X size={19} />
          </button>

        </div>


        {/* SELECTED SONG */}

        <div className="mb-6 rounded-xl border border-border bg-background p-4">

          <p className="truncate text-sm font-semibold">
            {track.title}
          </p>

          <p className="mt-1 truncate text-xs text-muted">
            {track.artist}
          </p>

        </div>


        {/* LOADING */}

        {loading && (
          <div className="flex justify-center py-12">

            <LoaderCircle
              size={28}
              className="animate-spin text-primary"
            />

          </div>
        )}


        {/* SIGN IN REQUIRED */}

        {!loading && !userId && !error && (
          <div className="space-y-4 py-6 text-center">

            <LockKeyhole
              size={35}
              className="mx-auto text-primary"
            />

            <h3 className="font-semibold">
              Sign in required
            </h3>

            <p className="text-sm text-muted">
              Sign in to save music to your playlists.
            </p>

            <Link
              href="/account"
              onClick={closeDialog}
              className="inline-block rounded-full bg-primary px-7 py-3 text-sm font-semibold text-background"
            >
              Sign in
            </Link>

          </div>
        )}


        {/* EMPTY PLAYLISTS */}

        {!loading &&
          userId &&
          !error &&
          playlists.length === 0 && (
            <div className="space-y-4 py-6 text-center">

              <ListMusic
                size={40}
                className="mx-auto text-primary"
              />

              <h3 className="font-semibold">
                No playlists yet.
              </h3>

              <p className="text-sm text-muted">
                Create your first playlist in Collection.
              </p>

              <Link
                href="/collection#playlists"
                onClick={closeDialog}
                className="inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-background"
              >
                Create playlist
              </Link>

            </div>
          )}


        {/* PLAYLIST LIST */}

        {!loading && userId && playlists.length > 0 && (
          <div className="max-h-72 space-y-2 overflow-y-auto">

            {playlists.map((playlist) => {
              const added =
                addedIds.has(playlist.id);

              return (
                <button
                  key={playlist.id}
                  type="button"
                  disabled={
                    added || addingId !== null
                  }
                  onClick={() =>
                    addToPlaylist(playlist)
                  }
                  className="flex w-full items-center gap-3 rounded-xl border border-transparent p-3 text-left transition hover:border-primary/30 hover:bg-primary/5 disabled:cursor-default"
                >

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">

                    <ListMusic size={24} />

                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-semibold">
                      {playlist.name}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {added
                        ? "Already added"
                        : "Private playlist"}
                    </p>

                  </div>

                  {addingId === playlist.id ? (
                    <LoaderCircle
                      size={20}
                      className="animate-spin text-primary"
                    />
                  ) : added ? (
                    <Check
                      size={22}
                      className="text-green-400"
                    />
                  ) : (
                    <Plus
                      size={22}
                      className="text-muted"
                    />
                  )}

                </button>
              );
            })}

          </div>
        )}


        {/* FEEDBACK */}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-green-400/20 bg-green-400/5 p-3 text-sm text-green-400"
          >
            {message}
          </p>
        )}


        {/* DONE BUTTON */}

        <button
          type="button"
          disabled={loading || addingId !== null}
          onClick={closeDialog}
          className="mt-6 w-full rounded-full border border-border py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50"
        >
          Done
        </button>

      </dialog>
    </>
  );
}
