
"use client";

import { useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";

import {
  Camera,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import UserAvatar, {
  getAvatarPath,
} from "./UserAvatar";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export default function AvatarEditor({
  user,
}: {
  user: User;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const avatarPath = getAvatarPath(user);

  // Upload new profile picture
  async function uploadAvatar(file: File) {
    if (busy) return;

    setError("");
    setMessage("");

    const extension = allowedTypes[file.type];

    if (!extension) {
      setError(
        "Please select a JPG, PNG or WEBP image."
      );
      return;
    }

    if (
      file.size === 0 ||
      file.size > MAX_FILE_SIZE
    ) {
      setError(
        "Image size must be between 1 byte and 2 MB."
      );
      return;
    }

    setBusy(true);

    try {
      // Verify the selected file can be decoded
      const bitmap = await createImageBitmap(file);
      bitmap.close();

      const supabase = createClient();

      const newPath =
        `${user.id}/${crypto.randomUUID()}.${extension}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase
        .storage
        .from("avatars")
        .upload(newPath, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Verify the current account
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (currentUser?.id !== user.id) {
        throw new Error(
          "Your session has changed. Please sign in again."
        );
      }

      // Save avatar path in the user account
      const { error: updateError } =
        await supabase.auth.updateUser({
          data: {
            avatar_path: newPath,
          },
        });

      if (updateError) throw updateError;

      // Remove previous picture after saving new one
      if (avatarPath) {
        const { error: cleanupError } =
          await supabase
            .storage
            .from("avatars")
            .remove([avatarPath]);

        if (cleanupError) {
          console.warn(
            "Old avatar cleanup failed:",
            cleanupError
          );
        }
      }

      setMessage("Profile picture updated.");

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to upload your profile picture."
      );
    } finally {
      setBusy(false);
    }
  }

  // Remove profile picture
  async function removeAvatar() {
    if (busy || !avatarPath) return;

    setError("");
    setMessage("");
    setBusy(true);

    try {
      const supabase = createClient();

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (currentUser?.id !== user.id) {
        throw new Error(
          "Your session has changed."
        );
      }

      // Clear profile metadata
      const { error: updateError } =
        await supabase.auth.updateUser({
          data: {
            avatar_path: null,
          },
        });

      if (updateError) throw updateError;

      // Remove file from Storage
      const { error: deleteError } = await supabase
        .storage
        .from("avatars")
        .remove([avatarPath]);

      if (deleteError) {
        setMessage(
          "Profile picture removed. Storage cleanup is pending."
        );
      } else {
        setMessage("Profile picture removed.");
      }

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to remove your profile picture."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">

      <div className="relative w-fit">

        {/* Profile picture */}
        <UserAvatar
          user={user}
          className="h-28 w-28 border-4 border-white/20 text-5xl shadow-xl sm:h-36 sm:w-36"
        />

        {/* Camera button */}
        <button
          type="button"
          aria-label="Change profile picture"
          title="Change profile picture"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/20 bg-surface text-primary shadow-lg transition hover:scale-105 hover:bg-primary hover:text-background disabled:opacity-50"
        >
          {busy ? (
            <LoaderCircle
              size={19}
              className="animate-spin"
            />
          ) : (
            <Camera size={20} />
          )}
        </button>

      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Upload profile picture"
        disabled={busy}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];

          event.currentTarget.value = "";

          if (file) {
            void uploadAvatar(file);
          }
        }}
      />

      {/* Upload and remove buttons */}
      <div className="flex flex-wrap items-center gap-3">

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="text-xs font-medium text-white/80 hover:text-white disabled:opacity-50"
        >
          {busy ? "Processing..." : "Change photo"}
        </button>

        {avatarPath && (
          <button
            type="button"
            disabled={busy}
            onClick={removeAvatar}
            className="flex items-center gap-1 text-xs text-red-300 hover:text-red-200 disabled:opacity-50"
          >
            <Trash2 size={13} />
            Remove
          </button>
        )}

      </div>

      <p className="text-[11px] text-white/60">
        JPG, PNG, WEBP · Max 2 MB
      </p>

      {error && (
        <p
          role="alert"
          className="max-w-xs text-xs text-red-300"
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="max-w-xs text-xs text-green-300"
        >
          {message}
        </p>
      )}

    </div>
  );
}
