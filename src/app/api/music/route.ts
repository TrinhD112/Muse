
import { NextRequest, NextResponse } from "next/server";

interface JamendoTrack {
  id: string | number;
  name: string;
  artist_name: string;
  album_name: string;
  audio: string;
  image: string;
  album_image: string;
  duration: number;
  license_ccurl: string;
  shareurl: string;
}

interface ChartTrack {
  id: number;
  artistId: string;
  position: number;
  type: string;
}

const BASE_URL = "https://api.jamendo.com/v3.0";

async function fetchJamendo<T>(
  endpoint: string,
  params: URLSearchParams
): Promise<T[]> {
  const response = await fetch(
    `${BASE_URL}/${endpoint}/?${params.toString()}`,
    {
      headers: {
        "User-Agent": "Muse/1.0",
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
  );

  const data = await response.json();

  if (
    !response.ok ||
    data.headers?.status !== "success" ||
    !Array.isArray(data.results)
  ) {
    console.error("Jamendo API error:", {
      endpoint,
      code: data.headers?.code,
      status: data.headers?.status,
    });

    throw new Error("Jamendo API request failed");
  }

  return data.results as T[];
}

export async function GET(request: NextRequest) {
  const clientId = process.env.JAMENDO_CLIENT_ID;

  if (!clientId) {
    return NextResponse.json(
      { error: "Missing Jamendo Client ID" },
      { status: 500 }
    );
  }

  const query = (
    request.nextUrl.searchParams.get("q") || ""
  ).trim().slice(0, 100);

  const genre = (
    request.nextUrl.searchParams.get("genre") || ""
  ).trim().toLowerCase().slice(0, 40);

  const limit = "20";

  try {
    let results: JamendoTrack[] = [];

    const trackParams = new URLSearchParams({
      client_id: clientId,
      format: "json",
      limit,
      imagesize: "300",
      audioformat: "mp31",
    });

    // MODE 1: Search music
    if (query) {
      trackParams.set("search", query);
      trackParams.set("type", "single albumtrack");

      results = await fetchJamendo<JamendoTrack>(
        "tracks",
        trackParams
      );
    }

    // MODE 2: Browse music by genre
    else if (genre) {
      const chartParams = new URLSearchParams({
        client_id: clientId,
        format: "json",
        tag: genre,
        limit,
      });

      const chartTracks = await fetchJamendo<ChartTrack>(
        "charts/track",
        chartParams
      );

      const trackIds = [
        ...new Set(
          chartTracks
            .map((track) => String(track.id))
            .filter((id) => /^\d+$/.test(id))
        ),
      ];

      if (trackIds.length === 0) {
        return NextResponse.json({ tracks: [] });
      }

      // Get full track details
      trackParams.set("id", trackIds.join(" "));
      trackParams.set("type", "single albumtrack");

      results = await fetchJamendo<JamendoTrack>(
        "tracks",
        trackParams
      );

      // Preserve the original chart order
      const trackMap = new Map(
        results.map((track) => [
          String(track.id),
          track,
        ])
      );

      results = trackIds.flatMap((id) => {
        const track = trackMap.get(id);
        return track ? [track] : [];
      });

      console.log("Selected genre:", genre);
      console.log("Chart tracks:", trackIds.length);
      console.log("Retrieved tracks:", results.length);
    }

    // MODE 3: Popular music
    else {
      trackParams.set("order", "popularity_week");

      results = await fetchJamendo<JamendoTrack>(
        "tracks",
        trackParams
      );
    }

    // Convert Jamendo data into Muse track format
    const tracks = results
      .filter((track) =>
        track.audio?.startsWith("https://")
      )
      .map((track) => ({
        id: `jamendo-${track.id}`,
        title: track.name,
        artist: track.artist_name,
        album: track.album_name || "Single",
        audioUrl: track.audio,
        image: track.image || track.album_image,
        duration: track.duration,
        licenseUrl: track.license_ccurl,
        sourceUrl: track.shareurl,
        color:
          "linear-gradient(135deg, #7956aa, #302344)",
      }));

    console.log("Available audio tracks:", tracks.length);

    return NextResponse.json({ tracks });

  } catch (error) {
    console.error(
      "Muse Music API:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to load music." },
      { status: 502 }
    );
  }
}
