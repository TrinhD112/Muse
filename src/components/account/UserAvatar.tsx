
"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function getAvatarPath(user: User) {
  const path = user.user_metadata?.avatar_path;

  if (typeof path !== "string") return null;

  const parts = path.split("/");

  if (
    parts.length !== 2 ||
    parts[0] !== user.id ||
    !/^[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(parts[1])
  ) {
    return null;
  }

  return path;
}

export default function UserAvatar({
  user,
  className = "",
}: {
  user: User;
  className?: string;
}) {
  const path = getAvatarPath(user);

  const [image, setImage] = useState<{
    path: string;
    url: string;
  } | null>(null);

  const fullName =
    String(user.user_metadata?.full_name || "") ||
    user.email?.split("@")[0] ||
    "Music Lover";

  const initial =
    fullName.trim().charAt(0).toUpperCase() || "M";

  useEffect(() => {
    if (!path) return;

    let active = true;
    let objectUrl: string | null = null;

    async function loadAvatar(filePath: string) {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .storage
          .from("avatars")
          .download(filePath);

        if (!active || error || !data) return;

        objectUrl = URL.createObjectURL(data);

        setImage({
          path: filePath,
          url: objectUrl,
        });

      } catch (error) {
        console.error("Avatar loading error:", error);
      }
    }

    void loadAvatar(path);

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [path]);

  const imageUrl =
    image?.path === path ? image?.url : null;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-bold text-background ${className}`}
    >
      {initial}

      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt="Profile picture"
          onError={() => setImage(null)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </span>
  );
}
