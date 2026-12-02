
"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/playerStore";

export default function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const repeat = usePlayerStore((s) => s.repeat);

  const setProgress = usePlayerStore((s) => s.setProgress);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setError = usePlayerStore((s) => s.setError);
  const nextTrack = usePlayerStore((s) => s.nextTrack);

  const trackId = currentTrack?.id;
  const audioUrl = currentTrack?.audioUrl;

  // Synchronize volume and repeat

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = volume;
    audio.loop = repeat;
  }, [volume, repeat, trackId, audioUrl]);

  // Handle playback

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio || !trackId || !audioUrl) return;

    let active = true;

    if (!isPlaying) {
      audio.pause();
      return;
    }

    async function startPlayback() {
      if (!audio) return;

      try {
        setError(null);

        // Retry loading if the previous attempt failed
        if (audio.error) {
          audio.load();
        }

        await audio.play();

      } catch (error) {
        if (
          !active ||
          audioRef.current !== audio ||
          usePlayerStore.getState().currentTrack?.id !== trackId
        ) {
          return;
        }

        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error("Muse playback error:", {
          trackId,
          audioUrl,
          error,
          mediaError: audio.error?.message,
        });

        setIsPlaying(false);

        if (
          error instanceof Error &&
          error.name === "NotAllowedError"
        ) {
          setError(
            "Playback was blocked. Press Play to try again."
          );
        } else if (!audio.error) {
          setError(
            "Unable to start playback. Please try again."
          );
        }
      }
    }

    void startPlayback();

    return () => {
      active = false;
    };
  }, [
    trackId,
    audioUrl,
    isPlaying,
    setError,
    setIsPlaying,
  ]);

  // No track selected

  if (!currentTrack) return null;

  return (
    <audio
      key={`${trackId}:${audioUrl}`}
      ref={audioRef}
      id="muse-audio"
      src={audioUrl}
      preload="metadata"

      onTimeUpdate={(event) => {
        if (event.currentTarget !== audioRef.current) {
          return;
        }

        setProgress(
          event.currentTarget.currentTime
        );
      }}

      onLoadedMetadata={(event) => {
        if (event.currentTarget !== audioRef.current) {
          return;
        }

        const duration =
          event.currentTarget.duration;

        setDuration(
          Number.isFinite(duration)
            ? duration
            : 0
        );
      }}

      onPlaying={(event) => {
        if (event.currentTarget !== audioRef.current) {
          return;
        }

        setError(null);
      }}

      onEnded={(event) => {
        if (event.currentTarget !== audioRef.current) {
          return;
        }

        const { queue } =
          usePlayerStore.getState();

        if (queue.length <= 1) {
          setIsPlaying(false);
        } else {
          nextTrack();
        }
      }}

      onError={(event) => {
        const audio = event.currentTarget;

        if (audio !== audioRef.current) return;

        const track =
          usePlayerStore.getState().currentTrack;

        if (!track || track.id !== trackId) return;

        const mediaError = audio.error;

        if (!mediaError) return;

        console.error("Muse audio error:", {
          trackId: track.id,
          title: track.title,
          audioUrl: track.audioUrl,
          errorCode: mediaError.code,
          errorMessage: mediaError.message,
          networkState: audio.networkState,
          readyState: audio.readyState,
        });

        setIsPlaying(false);

        switch (mediaError.code) {
          case 1:
            setError(
              "Playback was interrupted. Try again."
            );
            break;

          case 2:
            setError(
              "Network error while streaming. Try again."
            );
            break;

          case 3:
            setError(
              "Unable to decode this audio stream."
            );
            break;

          case 4:
            setError(
              `"${track.title}" could not be loaded from the music provider.`
            );
            break;

          default:
            setError(
              "An unexpected playback error occurred."
            );
        }
      }}
    />
  );
}
