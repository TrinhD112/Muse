
import { NextRequest, NextResponse } from "next/server";

const BASE_URL = "https://api.audius.co/v1";

export async function GET(request: NextRequest) {
  const savedId =
    request.nextUrl.searchParams.get("id") || "";

  if (!/^audius-[a-zA-Z0-9_-]{1,100}$/.test(savedId)) {
    return NextResponse.json(
      { error: "Invalid or unsupported track." },
      { status: 400 }
    );
  }

  const id = savedId.slice("audius-".length);

  try {
    const response = await fetch(
      `${BASE_URL}/tracks/${encodeURIComponent(id)}?app_name=Muse`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "This track is currently unavailable." },
        { status: 502 }
      );
    }

    const result = await response.json();
    const track = result.data;

    if (
      !track ||
      track.access?.stream !== true ||
      track.is_streamable === false ||
      track.is_stream_gated === true
    ) {
      return NextResponse.json(
        { error: "This track is not available for streaming." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      track: {
        id: `audius-${track.id}`,
        title: track.title,
        artist: track.user?.name || "Unknown Artist",
        album: "Audius",
        duration: track.duration,

        image:
          track.artwork?.["480x480"] ||
          track.artwork?.["150x150"],

        audioUrl:
          `${BASE_URL}/tracks/${encodeURIComponent(id)}/stream?app_name=Muse`,

        sourceUrl: track.permalink?.startsWith("/")
          ? `https://audius.co${track.permalink}`
          : undefined,

        color:
          "linear-gradient(135deg, #7956aa, #302344)",
      },
    });

  } catch (error) {
    console.error("Audius track error:", error);

    return NextResponse.json(
      { error: "Unable to load this track." },
      { status: 502 }
    );
  }
}

