
"use client";

import {
  useEffect,
  useSyncExternalStore,
} from "react";

type Preference = "compact" | "motion";

const EVENT_NAME = "muse-preferences-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function readPreference(key: Preference) {
  try {
    return (
      localStorage.getItem(`muse-${key}`) === "true"
    );
  } catch {
    return false;
  }
}

export function useMusePreference(key: Preference) {
  const value = useSyncExternalStore(
    subscribe,
    () => readPreference(key),
    () => false
  );

  function setValue(nextValue: boolean) {
    try {
      localStorage.setItem(
        `muse-${key}`,
        String(nextValue)
      );

      window.dispatchEvent(
        new Event(EVENT_NAME)
      );
    } catch {
      window.alert("Unable to save this preference.");
    }
  }

  return [value, setValue] as const;
}

export default function MusePreferences() {
  const [compact] = useMusePreference("compact");
  const [motion] = useMusePreference("motion");

  useEffect(() => {
    document.documentElement.dataset.museCompact =
      compact ? "1" : "0";

    document.documentElement.dataset.museMotion =
      motion ? "1" : "0";
  }, [compact, motion]);

  return null;
}
