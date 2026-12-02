
"use client";
import TrackActions from "@/components/music/TrackActions";
import { Heart } from "lucide-react";
import { useLikedSongs } from "@/hooks/useLikedSongs";
import { useEffect, useState } from "react";
import {
  AudioWaveform,
  Play,
  Pause,
  Search,
  LoaderCircle,
  ExternalLink,
  ChevronDown,
} from "lucide-react";

import type { Track } from "@/types/music";
import { usePlayerStore } from "@/stores/playerStore";
import GenreSection from "@/components/music/GenreSection";
import { genres } from "@/data/genres";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export default function TrackList() {
  const {
    likedIds,
    ready,
    saving,
    likeError,
  toggleLike,
  } = useLikedSongs();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState({
    search: "",
    genre: "",
    offset: 0,
    version: 0,
  });

  const [nextOffset, setNextOffset] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const search = request.search;
  const selectedGenre = request.genre;

  // Music Player State
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const genreName = genres.find(
    (genre) => genre.tag === selectedGenre
  )?.name;

  // Reset results when changing search or genre
  function resetTracks(search: string, genre: string) {
    setTracks([]);
    setNextOffset(null);
    setError("");
    setLoading(true);

    setRequest((previous) => ({
      search,
      genre,
      offset: 0,
      version: previous.version + 1,
    }));
  }

  // Select a music genre
  function selectGenre(genre: string) {
    setQuery("");
    resetTracks("", genre);
  }

  // Load more tracks
  function loadMore() {
    if (loading || nextOffset === null) return;

    setLoading(true);
    setError("");

    setRequest((previous) => ({
      ...previous,
      offset: nextOffset,
      version: previous.version + 1,
    }));
  }

  // Retry failed requests
  function retryRequest() {
    setError("");
    setLoading(true);

    setRequest((previous) => ({
      ...previous,
      version: previous.version + 1,
    }));
  }

  // Fetch music
  useEffect(() => {
    const controller = new AbortController();

    async function loadTracks() {
      try {
        const params = new URLSearchParams({
          offset: String(request.offset),
        });

        if (request.search) {
          params.set("q", request.search);
        } else if (request.genre) {
          params.set("genre", request.genre);
        }

        const response = await fetch(
          `/api/music/audius?${params.toString()}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load music."
          );
        }

        if (controller.signal.aborted) return;

        const newTracks: Track[] = Array.isArray(data.tracks)
          ? data.tracks
          : [];

        // Combine old and new tracks without duplicates
        setTracks((previous) => {
          const combined =
            request.offset === 0
              ? newTracks
              : [...previous, ...newTracks];

          return Array.from(
            new Map(
              combined.map((track) => [track.id, track])
            ).values()
          );
        });

        setNextOffset(
          typeof data.nextOffset === "number" &&
            data.nextOffset > request.offset
            ? data.nextOffset
            : null
        );

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTracks();

    return () => controller.abort();
  }, [request]);

  return (
    <section className="space-y-12">

      {/* Browse Genres */}
      <GenreSection
        selectedGenre={selectedGenre}
        onSelectGenre={selectGenre}
      />

      {/* Music Results */}
      <div id="tracks" className="scroll-mt-28 space-y-6">

        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-widest text-primary">
              THE MUSE SELECTION
            </p>

            <h2 className="font-display text-3xl font-bold">
              {search
                ? `Results for "${search}"`
                : selectedGenre
                  ? `${genreName || selectedGenre} tracks`
                  : "On rotation."}
            </h2>

            <p className="mt-2 text-sm text-muted">
              Discover music from independent artists.
            </p>
          </div>

          <a
            href="https://audius.co"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted hover:text-primary"
          >
            Music provided by Audius
          </a>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            resetTracks(query.trim(), "");
          }}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3"
        >
          <Search size={21} className="ml-2 text-muted" />

          <input
            type="search"
            aria-label="Search music"
            placeholder="Search songs or artists..."
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted"
          />

          <button
            type="submit"
            className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-background hover:brightness-110"
          >
            Search
          </button>
        </form>

        {/* Result Information */}
        <div className="flex items-center justify-between">
          <p
            aria-live="polite"
            className="text-sm text-muted"
          >
            Showing {tracks.length} tracks
          </p>

          {(search || selectedGenre) && (
            <button
              type="button"
              onClick={() => selectGenre("")}
              className="text-sm text-primary hover:underline"
            >
              Show all music
            </button>
          )}
        </div>

        {/* Initial Loading */}
        {loading && tracks.length === 0 && (
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border py-20"
          >
            <LoaderCircle
              size={32}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-muted">
              Finding your next favorite song...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && tracks.length === 0 && (
          <div className="rounded-3xl border border-border py-16 text-center">
            <p className="text-muted">
              {nextOffset !== null
                ? "No playable tracks on this page. Load more to continue."
                : "No tracks found. Try another genre or search."}
            </p>
          </div>
        )}
          {likeError && (
          <p
            role="alert"
            className="rounded-xl border border-primary/20 bg-primary/10 p-4 text-sm text-primary"
          >
            {likeError}
          </p>
        )}
        {/* Track List */}
        {tracks.length > 0 && (
          <div className="overflow-hidden rounded-3xl border border-border bg-surface/50">

            {tracks.map((track, index) => {
              const isCurrent =
                currentTrack?.id === track.id;

              const active = isCurrent && isPlaying;

              return (
                <article
                  key={track.id}
                  className={`flex items-center gap-4 border-b border-border p-4 transition last:border-b-0 hover:bg-surface-hover ${
                    isCurrent ? "bg-primary/10" : ""
                  }`}
                >

                  <span className="hidden w-6 text-xs text-muted sm:block">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  {/* Album Artwork */}
                  <div
                    style={{ background: track.color }}
                    className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                  >
                    <AudioWaveform size={25} />

                    {track.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={track.image}
                        alt={`${track.title} artwork`}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </div>

                  {/* Track Information */}
                  <div className="min-w-0 flex-1">
                    <h3
                      className={`truncate text-sm font-semibold ${
                        isCurrent
                          ? "text-primary"
                          : "text-foreground"
                      }`}
                    >
                      {track.title}
                    </h3>

                    <p className="mt-1 truncate text-xs text-muted">
                      {track.artist}
                    </p>

                    {track.sourceUrl && (
                      <a
                        href={track.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 flex w-fit items-center gap-1 text-[10px] text-muted hover:text-primary"
                      >
                        Audius
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  <span className="hidden text-xs text-muted lg:block">
                    Audius
                  </span>

                  <span className="hidden w-12 text-right text-xs text-muted sm:block">
                    {formatTime(track.duration || 0)}
                  </span>
                  
                  {/* Like Button */}
                  <button
                    type="button"
                    aria-label={
                      likedIds.has(track.id)
                        ? "Remove from liked songs"
                        : "Add to liked songs"
                    }
                    aria-pressed={likedIds.has(track.id)}
                    disabled={!ready || saving}
                    onClick={() => toggleLike(track)}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:scale-110 disabled:opacity-50 ${
                      likedIds.has(track.id)
                        ? "text-primary"
                        : "text-muted hover:text-primary"
                    }`}
                  >
                    <Heart
                      size={21}
                      fill={
                        likedIds.has(track.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>

                  {/* Track Actions */}
                  <TrackActions track={track} />

                  {/* Play Button */}
                  <button
                    type="button"
                    aria-label={`${active ? "Pause" : "Play"} ${track.title}`}
                    onClick={() => {
                      if (isCurrent) {
                        togglePlay();
                      } else {
                        playTrack(track, tracks);
                      }
                    }}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:scale-105 ${
                      active
                        ? "bg-accent text-background"
                        : "bg-background hover:bg-primary hover:text-background"
                    }`}
                  >
                    {active ? (
                      <Pause size={19} fill="currentColor" />
                    ) : (
                      <Play size={19} fill="currentColor" />
                    )}
                  </button>

                </article>
              );
            })}

          </div>
        )}

        {/* Error Handling */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-400/20 p-6 text-center"
          >
            <p className="text-sm text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={retryRequest}
              className="mt-4 text-sm text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Load More Button */}
        {!error && (
          <div className="flex flex-col items-center gap-4 pt-6">

            {nextOffset !== null && (
              <button
                type="button"
                disabled={loading}
                onClick={loadMore}
                className="flex items-center gap-3 rounded-full border border-primary bg-surface px-8 py-4 text-sm font-semibold text-primary transition hover:bg-primary hover:text-background disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                    Loading more tracks...
                  </>
                ) : (
                  <>
                    Load more tracks
                    <ChevronDown size={19} />
                  </>
                )}
              </button>
            )}

            {!loading &&
              tracks.length > 0 &&
              nextOffset === null && (
                <p className="text-sm text-muted">
                  You have reached the end of the list.
                </p>
              )}

            {tracks.length > 0 && (
              <p className="text-xs text-muted">
                {tracks.length} tracks loaded
              </p>
            )}

          </div>
        )}

      </div>
    </section>
  );
}
