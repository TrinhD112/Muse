
import { NextRequest, NextResponse } from "next/server";
import { getAudiusTracks } from "@/services/audius";

export async function GET(request: NextRequest) {
  const query = (
    request.nextUrl.searchParams.get("q") || ""
  ).trim().slice(0, 100);

  const genre = (
    request.nextUrl.searchParams.get("genre") || ""
  ).trim().toLowerCase().slice(0, 40);

  const offset = Number(
    request.nextUrl.searchParams.get("offset") || "0"
  );

  if (!Number.isSafeInteger(offset) || offset < 0) {
    return NextResponse.json(
      { error: "Invalid offset." },
      { status: 400 }
    );
  }

  try {
    const result = await getAudiusTracks(
      query,
      genre,
      offset
    );

    return NextResponse.json({
      provider: "audius",
      tracks: result.tracks,
      nextOffset: result.nextOffset,
    });

  } catch (error) {
    console.error("Audius API:", error);

    return NextResponse.json(
      { error: "Unable to load music from Audius." },
      { status: 502 }
    );
  }
}
