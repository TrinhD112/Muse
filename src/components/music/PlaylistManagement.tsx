
"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  Pencil,
  Ellipsis,
  Trash2,
  X,
  LoaderCircle,
  Save,
  AlertTriangle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface Playlist {
  id: string;
  name: string;
  description: string;
}

interface Props {
  playlist: Playlist;
  userId: string;
  onUpdated: (details: {
    name: string;
    description: string;
  }) => void;
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none! ring-0! shadow-none! focus:border-primary";

const cancelClass =
  "rounded-full border border-border px-6 py-3 text-sm font-medium text-muted hover:text-foreground disabled:opacity-50";

export default function PlaylistManagement({
  playlist,
  userId,
  onUpdated,
}: Props) {
  const router = useRouter();

  const busy = useRef(false);

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [mode, setMode] =
    useState<"edit" | "delete" | null>(null);

  const [name, setName] =
    useState(playlist.name);

  const [description, setDescription] =
    useState(playlist.description);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");


  // OPEN EDIT FORM

  function openEdit() {
    if (busy.current) return;

    setName(playlist.name);
    setDescription(playlist.description);

    setError("");
    setMessage("");
    setMenuOpen(false);
    setMode("edit");
  }


  // OPEN DELETE CONFIRMATION

  function openDelete() {
    if (busy.current) return;

    setError("");
    setMessage("");
    setMenuOpen(false);
    setMode("delete");
  }


  // CLOSE FORM

  function closeForm() {
    if (busy.current) return;

    setMode(null);
    setError("");
  }


  // UPDATE PLAYLIST

  async function savePlaylist(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy.current) return;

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
      setError("Playlist information is too long.");
      return;
    }

    busy.current = true;
    setLoading(true);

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

      const { data, error } = await supabase
        .from("playlists")
        .update({
          name: cleanName,
          description: cleanDescription,
        })
        .eq("id", playlist.id)
        .eq("user_id", userId)
        .select("name, description")
        .single();

      if (error) throw error;

      onUpdated(data);

      setMode(null);
      setMessage(
        "Playlist updated successfully."
      );

    } catch (error) {
      console.error("Update playlist:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to update playlist."
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }


  // DELETE PLAYLIST

  async function deletePlaylist() {
    if (busy.current || mode !== "delete") return;

    busy.current = true;

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || user?.id !== userId) {
        throw new Error(
          "Your session has changed."
        );
      }

      const { data, error } = await supabase
        .from("playlists")
        .delete()
        .eq("id", playlist.id)
        .eq("user_id", userId)
        .select("id")
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "Playlist could not be deleted."
        );
      }

      setMode(null);

      router.replace("/collection");

    } catch (error) {
      console.error("Delete playlist:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete playlist."
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }


  return (
    <div className="space-y-5">

      {/* PLAYLIST MANAGEMENT BUTTONS */}

      <div className="flex flex-wrap items-center gap-3">

        <button
          type="button"
          disabled={loading}
          onClick={openEdit}
          className="flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50"
        >
          <Pencil size={17} />
          Edit playlist
        </button>


        {/* THREE DOTS MENU */}

        <div
          className="relative"
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget as Node | null
              )
            ) {
              setMenuOpen(false);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setMenuOpen(false);
            }
          }}
        >

          <button
            type="button"
            aria-label="Playlist options"
            aria-expanded={menuOpen}
            disabled={loading}
            onClick={() =>
              setMenuOpen(!menuOpen)
            }
            className="flex h-12 w-12 items-center justify-center rounded-full border border-border text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <Ellipsis size={24} />
          </button>

          {menuOpen && (
            <div className="absolute left-0 top-full z-40 mt-3 w-60 rounded-2xl border border-border bg-surface p-2 shadow-2xl">

              <button
                type="button"
                onClick={openEdit}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm hover:bg-primary/10 hover:text-primary"
              >
                <Pencil size={18} />
                Edit details
              </button>

              <div className="my-1 border-t border-border" />

              <button
                type="button"
                onClick={openDelete}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-red-400 hover:bg-red-400/10"
              >
                <Trash2 size={18} />
                Delete playlist
              </button>

            </div>
          )}

        </div>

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


      {/* EDIT PLAYLIST FORM */}

      {mode === "edit" && (

        <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">

          <div className="mb-6 flex items-center justify-between">

            <h2 className="font-display text-2xl font-bold">
              Edit playlist details
            </h2>

            <button
              type="button"
              aria-label="Close edit form"
              onClick={closeForm}
              disabled={loading}
              className="text-muted hover:text-primary"
            >
              <X size={22} />
            </button>

          </div>

          <form
            onSubmit={savePlaylist}
            className="space-y-5"
          >

            <div className="space-y-2">

              <label
                htmlFor="edit-playlist-name"
                className="text-sm font-medium"
              >
                Playlist name
              </label>

              <input
                id="edit-playlist-name"
                type="text"
                value={name}
                required
                maxLength={100}
                disabled={loading}
                onChange={(event) =>
                  setName(event.target.value)
                }
                className={inputClass}
              />

              <p className="text-right text-xs text-muted">
                {name.length}/100
              </p>

            </div>


            <div className="space-y-2">

              <label
                htmlFor="edit-playlist-description"
                className="text-sm font-medium"
              >
                Description
              </label>

              <textarea
                id="edit-playlist-description"
                value={description}
                maxLength={500}
                rows={4}
                disabled={loading}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                className={`${inputClass} resize-y`}
              />

              <p className="text-right text-xs text-muted">
                {description.length}/500
              </p>

            </div>


            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-400"
              >
                {error}
              </p>
            )}


            <div className="flex flex-wrap justify-end gap-3">

              <button
                type="button"
                disabled={loading}
                onClick={closeForm}
                className={cancelClass}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || !name.trim()}
                className="flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-background hover:brightness-110 disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={18} />
                )}

                {loading
                  ? "Saving..."
                  : "Save changes"}
              </button>

            </div>

          </form>

        </section>

      )}


      {/* DELETE CONFIRMATION */}

      {mode === "delete" && (

        <section className="space-y-5 rounded-3xl border border-red-400/30 bg-surface p-6 sm:p-8">

          <div className="flex items-center gap-3">

            <AlertTriangle
              size={28}
              className="text-red-400"
            />

            <h2 className="font-display text-2xl font-bold">
              Delete playlist?
            </h2>

          </div>

          <p className="text-sm leading-relaxed text-muted">
            Are you sure you want to delete{" "}
            <strong className="text-foreground">
              {playlist.name}
            </strong>
            ? This playlist and its saved tracks
            will be permanently removed.
          </p>

          <p className="text-xs text-muted">
            Your liked songs and other playlists
            will not be affected.
          </p>


          {error && (
            <p
              role="alert"
              className="text-sm text-red-400"
            >
              {error}
            </p>
          )}


          <div className="flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={loading}
              onClick={closeForm}
              className={cancelClass}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={deletePlaylist}
              className="flex items-center gap-2 rounded-full bg-red-500 px-7 py-3 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
            >

              {loading ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Trash2 size={18} />
              )}

              {loading
                ? "Deleting..."
                : "Delete playlist"}

            </button>

          </div>

        </section>

      )}

    </div>
  );
}
