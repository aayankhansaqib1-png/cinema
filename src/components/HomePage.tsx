import React, { useMemo, useState } from 'react';
import { Armchair, ArrowRight, Film, Play, Sparkles, Speaker, Tv } from 'lucide-react';
import {
  EMPORIUM_BRANCH,
  EMPORIUM_TIER_SHOWCASE,
  MOVIE_FILTERS,
  MOVIES,
} from '../data/cinemaData';
import type { Movie, MovieFilter, ScreenTier } from '../types/cinema';
import { PosterVisual } from './PosterVisual';

interface HomePageProps {
  onSelectMovie: (movieId: string) => void;
  onOpenTrailer: (movie: Movie) => void;
}

const TIER_ICONS: Record<ScreenTier, React.ComponentType<{ className?: string }>> = {
  ultra: Speaker,
  premier: Film,
  studio: Tv,
  'platinum-vip': Armchair,
};

export const HomePage: React.FC<HomePageProps> = ({
  onSelectMovie,
  onOpenTrailer,
}) => {
  const [activeFilter, setActiveFilter] = useState<MovieFilter>('All');
  const [catalogMode, setCatalogMode] = useState<'now-showing' | 'coming-soon'>('now-showing');

  const spotlightMovie = MOVIES.find((m) => m.isSpotlight) ?? MOVIES[0];

  const filteredMovies = useMemo(() => {
    const base = MOVIES.filter((m) =>
      catalogMode === 'coming-soon' ? Boolean(m.isComingSoon) : !m.isComingSoon,
    );
    if (activeFilter === 'All') return base;
    return base.filter((m) => {
      if (activeFilter === 'Action' || activeFilter === 'Sci-Fi' || activeFilter === 'Drama') {
        return m.genres.includes(activeFilter);
      }
      if (activeFilter === '3D') return m.formats.includes('3D');
      if (activeFilter === 'Ultra Atmos') return m.formats.includes('ULTRA ATMOS');
      if (activeFilter === 'VIP Lounge') return m.formats.includes('VIP LOUNGE');
      return true;
    });
  }, [activeFilter, catalogMode]);

  const handleExperienceQuickFilter = (filterTarget: 'Ultra Atmos' | 'VIP Lounge' | 'All') => {
    setCatalogMode('now-showing');
    setActiveFilter(filterTarget);
    const el = document.getElementById('now-showing');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      {/* HERO SPOTLIGHT */}
      <section className="relative min-h-[70vh] sm:min-h-[78vh] w-full overflow-hidden border-b border-blue-400/15 bg-[#060B19]">
        {spotlightMovie.heroImage ? (
          <img
            src={spotlightMovie.heroImage}
            alt={`${spotlightMovie.title} widescreen cinema frame`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
          />
        ) : null}
        {/* Measured scrims for 4.5:1+ contrast */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060B19] via-[#060B19]/75 to-[#060B19]/25" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B19] via-transparent to-[#060B19]/45" />

        <div className="relative z-10 mx-auto flex min-h-[70vh] sm:min-h-[78vh] max-w-7xl flex-col justify-end px-4 pb-10 pt-14 sm:px-6 sm:pb-14 sm:pt-20 lg:px-8 lg:pb-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-[#38BDF8]">
              NOW SHOWING IN 9 FLAGSHIP AUDITORIUMS · {EMPORIUM_BRANCH.name.toUpperCase()}
            </p>

            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-[#F4F4F5] sm:text-5xl lg:text-6xl [text-wrap:balance]">
              {spotlightMovie.title}
            </h1>

            {/* Zero-pill unboxed metadata with middot separators */}
            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-300">
              <span className="font-medium text-[#38BDF8]">
                {spotlightMovie.formats.join(' · ')}
              </span>
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <span aria-hidden="true" className="text-slate-500">
                  /
                </span>
                <span className="tabular-nums">{spotlightMovie.durationLabel}</span>
              </span>
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-mono-tabular text-xs text-slate-200">
                  Rated {spotlightMovie.censorRating}
                </span>
              </span>
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span>{spotlightMovie.genres.join(', ')}</span>
              </span>
            </div>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              {spotlightMovie.synopsis}
            </p>

            <div className="mt-7 sm:mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={() => onSelectMovie(spotlightMovie.id)}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 cinema-ease hover:bg-[#3B82F6] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer sm:w-auto"
              >
                <span>Book Tickets</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenTrailer(spotlightMovie)}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg border border-sky-400/20 bg-[#060B19]/80 px-5 py-3.5 text-sm font-medium text-[#F4F4F5] backdrop-blur-xl transition-all duration-200 cinema-ease hover:border-[#38BDF8]/60 hover:text-[#38BDF8] whitespace-nowrap shrink-0 cursor-pointer sm:w-auto"
              >
                <Play className="h-4 w-4 text-[#38BDF8]" />
                <span>Watch Trailer</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FILTERABLE NOW SHOWING / COMING SOON GRID */}
      <section id="now-showing" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-5 border-b border-blue-400/15 pb-6 sm:gap-6 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F4F5] sm:text-4xl">
              {catalogMode === 'now-showing' ? 'Now Showing' : 'Coming Soon'}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {EMPORIUM_BRANCH.name} · Screens 1–9 · Select a feature to explore auditorium showtimes and 3D seat sightlines.
            </p>
          </div>

          {/* Segmented catalog toggle */}
          <div
            role="tablist"
            aria-label="Program schedule"
            className="grid w-full grid-cols-2 rounded-lg border border-blue-400/15 bg-[#0D162C] p-1 sm:inline-flex sm:w-auto sm:self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={catalogMode === 'now-showing'}
              onClick={() => setCatalogMode('now-showing')}
              className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer sm:min-h-0 ${
                catalogMode === 'now-showing'
                  ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-400 hover:text-[#F4F4F5]'
              }`}
            >
              Now Showing
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catalogMode === 'coming-soon'}
              onClick={() => setCatalogMode('coming-soon')}
              className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer sm:min-h-0 ${
                catalogMode === 'coming-soon'
                  ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-400 hover:text-[#F4F4F5]'
              }`}
            >
              Coming Soon
            </button>
          </div>
        </div>

        {/* Interactive Filter Bar — horizontally scrollable on mobile, wrapped on desktop */}
        <div
          className="mt-5 -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:mt-6 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label="Filter movies"
        >
          {MOVIE_FILTERS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`min-h-[38px] rounded-lg border px-3.5 py-2 text-xs font-medium transition-all duration-200 cinema-ease whitespace-nowrap shrink-0 cursor-pointer sm:min-h-0 ${
                  active
                    ? 'border-[#3B82F6] bg-[#2563EB]/20 text-[#38BDF8] shadow-sm shadow-blue-500/20'
                    : 'border-blue-400/15 bg-[#0D162C] text-slate-400 hover:border-blue-400/35 hover:text-[#F4F4F5]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* Movie Grid */}
        {filteredMovies.length === 0 ? (
          <div className="mt-12 rounded-xl border border-blue-400/15 bg-[#0D162C] p-10 text-center">
            <p className="font-display text-xl text-[#F4F4F5]">No titles match this filter</p>
            <p className="mt-2 text-sm text-slate-400">
              Reset the format or genre filter to view all scheduled films.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('All')}
              className="mt-5 rounded-lg border border-[#3B82F6]/60 px-4 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#2563EB]/15 cursor-pointer"
            >
              Show All Films
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMovies.map((movie) => (
              <article
                key={movie.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-blue-400/15 bg-[#0D162C] transition-all duration-300 cinema-ease hover:border-[#3B82F6]/50"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden">
                  <PosterVisual movie={movie} className="h-full w-full" />
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  {/* Quiet 1-line unboxed kicker */}
                  <p className="text-xs font-medium text-[#38BDF8]">
                    {movie.formats.join(' · ')}
                  </p>

                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F4F5]">
                    {movie.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                    <span>{movie.genres.join(' / ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{movie.durationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-slate-300">{movie.censorRating}</span>
                    {!movie.isComingSoon && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-slate-300">IMDb {movie.imdbRating}</span>
                      </>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-400">
                    {movie.synopsis}
                  </p>

                  <div className="mt-5 flex items-center gap-3 pt-2">
                    {movie.isComingSoon ? (
                      <button
                        type="button"
                        onClick={() => onOpenTrailer(movie)}
                        className="min-h-[44px] flex-1 rounded-lg border border-blue-400/20 bg-[#060B19] px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] transition-colors hover:border-[#3B82F6] hover:text-[#38BDF8] cursor-pointer sm:min-h-0"
                      >
                        Preview Teaser · {movie.releaseDate}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectMovie(movie.id)}
                          className="min-h-[44px] flex-1 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/25 transition-colors hover:bg-[#3B82F6] cursor-pointer sm:min-h-0"
                        >
                          Get Tickets
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTrailer(movie)}
                          aria-label={`Watch trailer for ${movie.title}`}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-blue-400/20 bg-[#060B19] text-slate-300 transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8] cursor-pointer sm:h-9 sm:w-9"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* CINEMA EXPERIENCES SHOWCASE STRIP — ALL 4 EMPORIUM TIERS */}
      <section
        id="experiences"
        className="border-t border-blue-400/15 bg-[#080F21] py-12 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-[#38BDF8]">
              9-SCREEN EMPORIUM MULTIPLEX ARCHITECTURE
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F4F4F5] sm:text-4xl">
              Four Signature Screening Tiers
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Preview proportional 3D architecture and exact eye-level sightlines across Screens 1–9 before selecting your seats.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {EMPORIUM_TIER_SHOWCASE.map((item) => {
              const Icon = TIER_ICONS[item.tier];
              const isPlatinumTier = item.tier === 'platinum-vip';
              return (
                <div
                  key={item.tier}
                  className={`flex flex-col justify-between rounded-xl border bg-[#0D162C] p-5 transition-colors ${
                    isPlatinumTier
                      ? 'border-[#E2E8F0]/25 hover:border-[#E2E8F0]/55'
                      : 'border-blue-400/15 hover:border-[#3B82F6]/45'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold tracking-wider ${
                          isPlatinumTier ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                        }`}
                      >
                        {item.screenRangeLabel}
                      </span>
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isPlatinumTier ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                        }`}
                      />
                    </div>

                    <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F4F5]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 font-mono-tabular text-xs font-semibold text-slate-200">
                      {item.priceSummary}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                    <p className="mt-4 font-mono-tabular text-[11px] leading-relaxed text-slate-500">
                      {item.capacityLine}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-blue-400/15 pt-4">
                    <button
                      type="button"
                      onClick={() => handleExperienceQuickFilter(item.filterTarget)}
                      className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                        isPlatinumTier
                          ? 'text-[#E2E8F0] hover:text-white'
                          : 'text-[#38BDF8] hover:text-sky-300'
                      }`}
                    >
                      <span>
                        {item.tier === 'ultra'
                          ? 'Explore ULTRA Screen 1'
                          : item.tier === 'platinum-vip'
                            ? 'Explore Platinum VIP'
                            : 'View Scheduled Films'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-blue-400/15 bg-[#060B19] py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#F4F4F5]">Universal Cinemas</p>
            <p className="mt-1 text-xs text-slate-400">{EMPORIUM_BRANCH.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
              Daily Showtimes 12:00 PM – 12:30 AM
            </span>
            <span>Screens 1–9 · Level 2</span>
            <span>© 2026 Universal Cinemas</span>
          </div>
        </div>
      </footer>
    </main>
  );
};
