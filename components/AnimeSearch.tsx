"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";

export default function AnimeSearch() {
  const [q, setQ] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const { set, setThemePreset, loading } = useStore();

  const searchAnime = async () => {
    if (!q.trim()) return;
    set({ loading: true });

    try {
      const res = await fetch(
        `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=1`,
      );
      const data = await res.json();

      const anime = data?.data?.[0];
      if (anime) {
        setThemePreset(anime.title);
        set({
          bg: anime.images?.jpg?.large_image_url,
          selectedAnime: anime,
        });
      }
    } catch (e) {
      console.error(e);
    }

    set({ loading: false });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") searchAnime();
  };

  return (
    <div className="w-full">
      <div
        className={`
        relative group
        ${isFocused ? "transform scale-[1.02]" : ""}
        transition-all duration-300
      `}
      >
        <div
          className={`
          absolute -inset-1 rounded-2xl blur opacity-0
          ${isFocused ? "opacity-40" : "group-hover:opacity-20"}
          bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600
          transition-opacity duration-500
        `}
        />

        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                className={`w-5 h-5 transition-colors duration-300 ${isFocused ? "text-pink-400" : "text-zinc-500"}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>

            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Quick anime search..."
              disabled={loading}
              className={`
                w-full pl-12 pr-4 py-3
                bg-zinc-900/80 backdrop-blur-xl
                border border-zinc-800 rounded-xl
                text-zinc-100 placeholder-zinc-500
                focus:outline-none focus:border-pink-500/50 focus:ring-2 focus:ring-pink-500/20
                transition-all duration-300
                disabled:opacity-50
              `}
            />
          </div>

          <button
            onClick={searchAnime}
            disabled={loading || !q.trim()}
            className={`
              relative overflow-hidden
              px-4 py-3 rounded-xl
              font-semibold text-sm
              transition-all duration-300
              disabled:opacity-50 disabled:cursor-not-allowed
              ${
                loading
                  ? "bg-zinc-800 text-zinc-400"
                  : "bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 text-white hover:shadow-lg hover:shadow-purple-500/25 hover:scale-105 active:scale-95"
              }
            `}
          >
            {loading ? (
              <svg
                className="w-5 h-5 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
