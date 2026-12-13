import React, { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Film, Play, Users, UtensilsCrossed } from 'lucide-react';
import {
  EMPORIUM_BRANCH,
  EMPORIUM_SCREEN_LIST,
  getSevenDaySchedule,
  getShowtimesForMovie,
} from '../data/cinemaData';
import type { Movie, ScreenSpec, Showtime } from '../types/cinema';
import { formatPkr } from '../utils/cinemaEngine';
import { PosterVisual } from './PosterVisual';

interface MovieDetailsPageProps {
  movie: Movie;
  selectedDateIndex: number;
  onSelectDateIndex: (idx: number) => void;
  onBackHome: () => void;
  onOpenTrailer: (movie: Movie) => void;
  onSelectShowtime: (showtime: Showtime) => void;
}

export const MovieDetailsPage: React.FC<MovieDetailsPageProps> = ({
  movie,
  selectedDateIndex,
  onSelectDateIndex,
  onBackHome,
  onOpenTrailer,
  onSelectShowtime,
}) => {
  const days = useMemo(() => getSevenDaySchedule(), []);
  const [hoveredShowtimeId, setHoveredShowtimeId] = useState<string | null>(null);

  const showtimes = useMemo(
    () => getShowtimesForMovie(movie.id, selectedDateIndex),
    [movie.id, selectedDateIndex],
  );

  const groupedByScreen = useMemo(() => {
    const groups: { spec: ScreenSpec; times: Showtime[] }[] = [];
    EMPORIUM_SCREEN_LIST.forEach((spec) => {
      const times = showtimes.filter((st) => st.screenId === spec.id);
      if (times.length > 0) {
        groups.push({ spec, times });
      }
    });
    return groups;
  }, [showtimes]);

  const formatScreenPriceRange = (spec: ScreenSpec) => {
    if (!spec.primeZone) {
      return `${formatPkr(spec.standardPricePkr)} / recliner`;
    }
    return `${formatPkr(spec.standardPricePkr)} – ${formatPkr(spec.primeZone.pricePkr)}`;
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-12">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-[#38BDF8] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Now Showing</span>
      </button>

      {/* MOVIE DETAILS HEADER */}
      <section className="mt-5 grid grid-cols-1 gap-6 sm:mt-6 sm:gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4">
          <div className="mx-auto aspect-[3/4] max-w-[240px] overflow-hidden rounded-xl border border-blue-400/15 bg-[#0D162C] sm:max-w-sm lg:max-w-none">
            <PosterVisual movie={movie} className="h-full w-full" />
          </div>
        </div>

        <div className="min-w-0 lg:col-span-8">
          <p className="text-xs font-medium tracking-widest text-[#38BDF8]">
            {EMPORIUM_BRANCH.name.toUpperCase()} · {movie.formats.join(' · ')}
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F4F4F5] sm:text-5xl [text-wrap:balance]">
            {movie.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-300">
            <span>{movie.genres.join(' / ')}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
              {movie.durationLabel}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono-tabular text-slate-200">Rated {movie.censorRating}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>{movie.language}</span>
          </div>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300">{movie.synopsis}</p>

          <div className="mt-6 grid grid-cols-1 gap-4 border-y border-blue-400/15 py-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-400">Director</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-[#F4F4F5]">
                <Film className="h-3.5 w-3.5 text-[#38BDF8]" />
                {movie.director}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Principal Cast</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-[#F4F4F5]">
                <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                {movie.cast.join(', ')}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenTrailer(movie)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-blue-400/20 bg-[#0D162C] px-5 py-3 text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8] cursor-pointer sm:w-auto"
            >
              <Play className="h-4 w-4 text-[#38BDF8]" />
              <span>Watch Official Trailer</span>
            </button>
          </div>

          {/* 7-DAY HORIZONTAL DATE SELECTOR */}
          <div className="mt-8 sm:mt-10">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400">
              SELECT SHOW DATE
            </h2>
            <div className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0 sm:pb-0">
              {days.map((day) => {
                const isSelected = day.index === selectedDateIndex;
                return (
                  <button
                    key={day.index}
                    type="button"
                    onClick={() => onSelectDateIndex(day.index)}
                    className={`flex min-h-[54px] min-w-[74px] shrink-0 flex-col items-center justify-center rounded-lg border px-2.5 py-2.5 transition-all duration-200 cinema-ease cursor-pointer sm:min-w-0 ${
                      isSelected
                        ? 'border-[#3B82F6] bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                        : 'border-blue-400/15 bg-[#0D162C] text-slate-300 hover:border-blue-400/40 hover:text-[#F4F4F5]'
                    }`}
                  >
                    <span className="text-[11px] font-medium whitespace-nowrap">
                      {day.dayShort}
                    </span>
                    <span className="mt-0.5 font-mono-tabular text-sm font-semibold whitespace-nowrap">
                      {day.dateNumber} {day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AUDITORIUM / SCREEN GROUPING */}
          <div className="mt-8 space-y-4 sm:mt-10 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold tracking-wider text-slate-400">
                SELECT AUDITORIUM & SHOWTIME
              </h2>
              <span className="text-xs text-slate-400">
                Tap any showtime to enter that hall&apos;s proportional 3D sightline view
              </span>
            </div>

            {groupedByScreen.map(({ spec, times }) => {
              const isVip = spec.tier === 'platinum-vip';
              return (
                <div
                  key={spec.id}
                  className={`rounded-xl border bg-[#0D162C] p-4 sm:p-6 ${
                    isVip ? 'border-[#E2E8F0]/25' : 'border-blue-400/15'
                  }`}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="font-display text-lg font-semibold text-[#F4F4F5] sm:text-xl">
                          {spec.screenNumber} — {spec.name}
                        </h3>
                        {spec.hasInSeatDining && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0]">
                            <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                            In-Seat Dining & Lounge Wait-Service
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {spec.audioSpec} · {spec.specLine}
                      </p>
                    </div>
                    <div
                      className={`font-mono-tabular text-sm font-semibold shrink-0 ${
                        isVip ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                      }`}
                    >
                      {formatScreenPriceRange(spec)}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:flex sm:flex-wrap sm:gap-3">
                    {times.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onMouseEnter={() => setHoveredShowtimeId(st.id)}
                        onMouseLeave={() => setHoveredShowtimeId(null)}
                        onClick={() => onSelectShowtime(st)}
                        className={`group min-h-[54px] min-w-0 rounded-lg border px-3.5 py-2.5 text-left transition-all duration-200 cinema-ease cursor-pointer sm:px-4 ${
                          hoveredShowtimeId === st.id
                            ? 'border-[#3B82F6] bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                            : 'border-blue-400/20 bg-[#060B19] text-[#F4F4F5] hover:border-[#3B82F6]'
                        }`}
                      >
                        <span className="block font-mono-tabular text-sm font-semibold whitespace-nowrap">
                          {st.time}
                        </span>
                        <span
                          className={`block truncate text-[11px] ${
                            hoveredShowtimeId === st.id ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {st.formatLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
};
