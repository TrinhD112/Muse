
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import {
  Plus,
  X,
  ListMusic,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface Playlist {
  id: string;
  user_id: string;
  name: string;
  description: string;
  cover_path: string | null;
  created_at: string;
}

const colors = [
  "linear-gradient(135deg, #7956aa, #302344)",
  "linear-gradient(135deg, #426580, #202d46)",
  "linear-gradient(135deg, #a45c76, #492b48)",
  "linear-gradient(135deg, #687e50, #293d30)",
  "linear-gradient(135deg, #b17b4b, #563647)",
];

const columns =
  "id, user_id, name, description, cover_path, created_at";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none! ring-0! shadow-none! focus:border-primary";

export default function PlaylistSection({
  userId,
}: {
  userId: string;
}) {
  const [playlists, setPlaylists] =
    useState<Playlist[]>([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  // Load playlists from Supabase

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadPlaylists() {
      try {
        const items: Playlist[] = [];
        const pageSize = 100;

        for (
          let offset = 0;
          ;
          offset += pageSize
        ) {
          const { data, error } = await supabase
            .from("playlists")
            .select(columns)
            .eq("user_id", userId)
            .order("created_at", {
              ascending: false,
            })
            .order("id")
            .range(offset, offset + pageSize - 1);

          if (!active) return;
          if (error) throw error;

          items.push(...(data ?? []));

          if (!data || data.length < pageSize) {
            break;
          }
        }

        if (active) {
          setPlaylists(items);
        }

      } catch (error) {
        console.error("Playlist loading error:", error);

        if (active) {
          setLoadError("Unable to load your playlists.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPlaylists();

    return () => {
      active = false;
    };
  }, [userId, reload]);

  // Open create playlist form

  function openForm() {
    setName("");
    setDescription("");
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  // Create a new playlist

  async function createPlaylist(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (creating || loading || loadError) return;

    setError("");
    setMessage("");

    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      setError("Please enter a playlist name.");
      return;
    }

    if (
      cleanName.length > 100 ||
      cleanDescription.length > 500
    ) {
      setError("Your playlist information is too long.");
      return;
    }

    setCreating(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("playlists")
        .insert({
          user_id: userId,
          name: cleanName,
          description: cleanDescription,
        })
        .select(columns)
        .single();

      if (error) throw error;

      setPlaylists((previous) => [
        data,
        ...previous,
      ]);

      setName("");
      setDescription("");
      setFormOpen(false);

      setMessage("Your playlist has been created.");

    } catch (error) {
      console.error("Create playlist error:", error);

      setError(
        "Unable to create your playlist. Please try again."
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <section
      id="playlists"
      className="scroll-mt-28 space-y-6"
    >

      {/* SECTION HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-primary">
            YOUR PERSONAL SOUND
          </p>

          <h2 className="font-display text-3xl font-bold">
            Your playlists.
          </h2>

          <p className="mt-2 text-sm text-muted">
            Create a soundtrack for every moment.
          </p>
        </div>

        <button
          type="button"
          onClick={openForm}
          disabled={creating || loading || !!loadError}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-background transition hover:brightness-110 disabled:opacity-50"
        >
          <Plus size={19} />
          Create playlist
        </button>

      </div>

      {/* SUCCESS MESSAGE */}

      {message && (
        <p
          role="status"
          className="rounded-xl border border-green-400/20 bg-green-400/5 p-4 text-sm text-green-400"
        >
          {message}
        </p>
      )}

      {/* CREATE PLAYLIST FORM */}

      {formOpen && (
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">

          <div className="mb-6 flex items-center justify-between">

            <div>
              <h3 className="font-display text-2xl font-bold">
                Create playlist
              </h3>

              <p className="mt-2 text-sm text-muted">
                Make something that sounds like you.
              </p>
            </div>

            <button
              type="button"
              aria-label="Close form"
              disabled={creating}
              onClick={() => setFormOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-muted hover:text-primary"
            >
              <X size={20} />
            </button>

          </div>

          <form
            onSubmit={createPlaylist}
            className="space-y-5"
          >

            {/* NAME */}

            <div className="space-y-2">

              <label
                htmlFor="playlist-name"
                className="text-sm font-medium"
              >
                Playlist name
              </label>

              <input
                id="playlist-name"
                type="text"
                value={name}
                required
                maxLength={100}
                disabled={creating}
                placeholder="e.g. Late Night Drive"
                onChange={(event) =>
                  setName(event.target.value)
                }
                className={inputClass}
              />

              <p className="text-right text-xs text-muted">
                {name.length}/100
              </p>

            </div>

            {/* DESCRIPTION */}

            <div className="space-y-2">

              <label
                htmlFor="playlist-description"
                className="text-sm font-medium"
              >
                Description (optional)
              </label>

              <textarea
                id="playlist-description"
                value={description}
                maxLength={500}
                rows={4}
                disabled={creating}
                placeholder="Describe your playlist..."
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                className={`${inputClass} resize-y`}
              />

              <p className="text-right text-xs text-muted">
                {description.length}/500
              </p>

            </div>

            <div className="flex items-center gap-2 text-xs text-muted">
              <LockKeyhole size={15} />
              This playlist is private.
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-400"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3">

              <button
                type="button"
                disabled={creating}
                onClick={() => setFormOpen(false)}
                className="rounded-full border border-border px-6 py-3 text-sm text-muted hover:text-foreground"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating || !name.trim()}
                className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-background disabled:opacity-50"
              >

                {creating ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Plus size={18} />
                )}

                {creating
                  ? "Creating..."
                  : "Create playlist"}

              </button>

            </div>

          </form>

        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="flex justify-center py-16">
          <LoaderCircle
            size={30}
            className="animate-spin text-primary"
          />
        </div>
      )}

      {/* DATABASE ERROR */}

      {loadError && (
        <div className="space-y-3 rounded-xl border border-red-400/20 p-4">

          <p role="alert" className="text-sm text-red-400">
            {loadError}
          </p>

          <button
            type="button"
            onClick={() => {
              setLoadError("");
              setLoading(true);
              setReload((previous) => previous + 1);
            }}
            className="text-sm text-primary"
          >
            Try again
          </button>

        </div>
      )}

      {/* PLAYLIST GRID */}

      {!loading && !loadError && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">

          {playlists.map((playlist, index) => (

            <Link
            key={playlist.id}
             href={`/playlist/${playlist.id}`}
            className="block cursor-pointer rounded-2xl border border-border bg-surface p-3 transition hover:-translate-y-1 hover:border-primary hover:shadow-xl"
            >

              <div
                style={{
                  background:
                    colors[index % colors.length],
                }}
                className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl"
              >

                <div className="absolute h-3/4 w-3/4 rounded-full border border-white/10" />

                <div className="absolute h-1/2 w-1/2 rounded-full border border-white/10" />

                <ListMusic
                  size={48}
                  strokeWidth={1.5}
                  className="relative text-white/80"
                />

                <span className="absolute left-3 top-3 text-[10px] font-semibold tracking-widest text-white/70">
                  MUSE MIX
                </span>

              </div>

              <div className="space-y-2 px-1 py-4">

                <h3
                  title={playlist.name}
                  className="truncate font-display text-base font-semibold"
                >
                  {playlist.name}
                </h3>

                <p className="line-clamp-2 text-xs text-muted">
                  {playlist.description ||
                    "Personal playlist"}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <LockKeyhole size={12} />
                  Private playlist
                </div>

              </div>

            </Link>
          ))}

          {/* NEW PLAYLIST CARD */}

          <button
            type="button"
            onClick={openForm}
            disabled={creating}
            className="group rounded-2xl border border-dashed border-border bg-surface/40 p-3 text-left transition hover:border-primary hover:bg-primary/5"
          >

            <div className="flex aspect-square items-center justify-center rounded-xl bg-background">

              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary transition group-hover:scale-110">
                <Plus size={32} />
              </div>

            </div>

            <div className="space-y-2 px-1 py-4">

              <h3 className="font-display text-base font-semibold">
                New playlist
              </h3>

              <p className="text-xs text-muted">
                Create your own
              </p>

            </div>

          </button>

        </div>
      )}

    </section>
  );
}
