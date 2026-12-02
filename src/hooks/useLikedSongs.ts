
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Track } from "@/types/music";

export function useLikedSongs() {
  const [userId, setUserId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [likeError, setLikeError] = useState("");

  const activeUser = useRef<string | null | undefined>(undefined);
  const generation = useRef(0);
  const busy = useRef(false);

  // Monitor authentication
  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const id = session?.user.id ?? null;

        if (activeUser.current === id) return;

        activeUser.current = id;
        generation.current += 1;
        busy.current = false;

        setUserId(id);
        setLikedIds(new Set());
        setSaving(false);
        setLikeError("");
        setReady(!id);
      }
    );

    return () => {
      subscription.unsubscribe();
      activeUser.current = undefined;
      generation.current += 1;
    };
  }, []);

  // Load saved songs
  useEffect(() => {
    if (!userId) return;

    const supabase = createClient();
    let cancelled = false;

    async function loadLikes() {
      try {
        const ids = new Set<string>();
        const pageSize = 500;

        for (let offset = 0; ; offset += pageSize) {
          const { data, error } = await supabase
            .from("liked_songs")
            .select("track_id")
            .eq("user_id", userId)
            .order("track_id")
            .range(offset, offset + pageSize - 1);

          if (cancelled || activeUser.current !== userId) return;
          if (error) throw error;

          for (const row of data ?? []) {
            ids.add(row.track_id);
          }

          if (!data || data.length < pageSize) break;
        }

        setLikedIds(ids);
        setReady(true);
      } catch {
        if (!cancelled && activeUser.current === userId) {
          setLikeError("Unable to load liked songs. Please refresh.");
        }
      }
    }

    void loadLikes();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Like or unlike a song
  async function toggleLike(track: Track) {
    setLikeError("");

    if (!userId) {
      setLikeError("Please sign in to save your favorite songs.");
      return;
    }

    if (!ready || busy.current) return;

    const supabase = createClient();
    const alreadyLiked = likedIds.has(track.id);
    const version = generation.current;

    busy.current = true;
    setSaving(true);

    try {
      if (alreadyLiked) {
        const { error } = await supabase
          .from("liked_songs")
          .delete()
          .eq("user_id", userId)
          .eq("track_id", track.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("liked_songs")
          .insert({
            user_id: userId,
            track_id: track.id,
            title: track.title,
            artist: track.artist,
          });

        if (error && error.code !== "23505") {
          throw error;
        }
      }

      if (generation.current !== version) return;

      setLikedIds((previous) => {
        const updated = new Set(previous);

        if (alreadyLiked) {
          updated.delete(track.id);
        } else {
          updated.add(track.id);
        }

        return updated;
      });

    } catch (error) {
      console.error("Liked songs error:", error);

      if (generation.current === version) {
        setLikeError("Unable to update liked songs. Please try again.");
      }
    } finally {
      if (generation.current === version) {
        busy.current = false;
        setSaving(false);
      }
    }
  }

  return {
    userId,
    likedIds,
    ready,
    saving,
    likeError,
    toggleLike,
  };
}
