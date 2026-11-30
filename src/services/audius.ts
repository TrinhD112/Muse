
import type { Track } from "@/types/music";

const BASE_URL = "https://api.audius.co/v1";

interface AudiusTrack {
  id: string;
  title: string;
  genre: string;
  duration: number;
  permalink?: string;
  is_streamable?: boolean;
  is_stream_gated?: boolean;

  access?: {
    stream?: boolean;
    download?: boolean;
  };

  user: {
    name: string;
  };

  artwork?: {
    "150x150"?: string;
    "480x480"?: string;
    "1000x1000"?: string;
  };
}

const genreMap: Record<string, string> = {
  pop: "Pop",
  rock: "Rock",
  hiphop: "Hip-Hop/Rap",
  electronic: "Electronic",
  jazz: "Jazz",
  rnb: "R&B/Soul",
  classical: "Classical",
  alternative: "Alternative",
  country: "Country",
  metal: "Metal",
  blues: "Blues",
  reggae: "Reggae",
  folk: "Folk",
  house: "House",
  lofi: "Lo-Fi",
  ambient: "Ambient",
};

export async function getAudiusTracks(
  query = "",
  genre = "",
  offset = 0
): Promise<{
  tracks: Track[];
  nextOffset: number | null;
}> {
  const limit = 20;

  const params = new URLSearchParams({
    app_name: "Muse",
    limit: String(limit),
    offset: String(offset),
  });

  let endpoint = "tracks/trending";

  // Search music
  if (query) {
    endpoint = "tracks/search";
    params.set("query", query);
  }

  // Browse music by genre
  else if (genre) {
    const audiusGenre = genreMap[genre];

    if (!audiusGenre) {
      return {
        tracks: [],
        nextOffset: null,
      };
    }

    params.set("genre", audiusGenre);
  }

  // Fetch music from Audius
  const response = await fetch(
    `${BASE_URL}/${endpoint}?${params.toString()}`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Audius API error: ${response.status}`
    );
  }

  const data = await response.json();

  if (!Array.isArray(data.data)) {
    throw new Error("Invalid Audius response");
  }

  // Convert Audius data to Muse Track format
  const tracks: Track[] = (data.data as AudiusTrack[])
    .filter(
      (track) =>
        track.id &&
        track.access?.stream === true &&
        track.is_streamable !== false &&
        track.is_stream_gated !== true
    )
    .map((track) => ({
      id: `audius-${track.id}`,
      title: track.title,
      artist: track.user?.name || "Unknown Artist",
      album: "Audius",
      duration: track.duration,

      image:
        track.artwork?.["480x480"] ||
        track.artwork?.["150x150"],

      audioUrl:
        `${BASE_URL}/tracks/${encodeURIComponent(track.id)}/stream?app_name=Muse`,

      sourceUrl: track.permalink?.startsWith("/")
        ? `https://audius.co${track.permalink}`
        : undefined,

      color:
        "linear-gradient(135deg, #7956aa, #302344)",
    }));

  // Pagination
  const nextOffset = offset + limit;

  const hasMore =
    data.data.length >= limit &&
    (query ? true : nextOffset < 100);

  return {
    tracks,
    nextOffset: hasMore ? nextOffset : null,
  };
}
