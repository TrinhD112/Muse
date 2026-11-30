
"use client";

import { AudioWaveform, ArrowUpRight } from "lucide-react";
import { genres } from "@/data/genres";

interface GenreSectionProps {
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
}

export default function GenreSection({
  selectedGenre,
  onSelectGenre,
}: GenreSectionProps) {
  return (
    <section id="genres" className="scroll-mt-28 space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-widest text-primary">
          EXPLORE YOUR SOUND
        </p>

        <h2 className="font-display text-3xl font-bold">
          Beyond genres.
        </h2>

        <p className="mt-2 text-sm text-muted">
          Discover music without boundaries.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {genres.map((genre) => {
          const active = selectedGenre === genre.tag;

          return (
            <button
              key={genre.name}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectGenre(genre.tag)}
              style={{ backgroundColor: genre.color }}
              className={`group relative flex min-h-28 flex-col justify-between overflow-hidden rounded-2xl border-2 p-4 text-left transition duration-300 hover:-translate-y-1 hover:brightness-110 ${
                active ? "border-accent" : "border-transparent"
              }`}
            >
              <AudioWaveform
                size={90}
                strokeWidth={1}
                className="absolute -bottom-5 -right-4 text-white/15 transition group-hover:scale-125"
                aria-hidden="true"
              />

              <div className="relative flex justify-end">
                <ArrowUpRight size={18} />
              </div>

              <h3 className="relative font-display text-lg font-bold text-white">
                {genre.name}
              </h3>
            </button>
          );
        })}
      </div>
    </section>
  );
}
