import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Calendar, Pause, Play, Ticket, X } from 'lucide-react';
import type { Booking, Movie } from '../types/cinema';
import { formatPkr } from '../utils/cinemaEngine';

interface TrailerModalProps {
  movie: Movie | null;
  onClose: () => void;
  onBookMovie: (movieId: string) => void;
}

const REEL_DURATION_SEC = 18;

export const TrailerModal: React.FC<TrailerModalProps> = ({
  movie,
  onClose,
  onBookMovie,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    if (!movie) return;
    setIsPlaying(true);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, onClose]);

  useEffect(() => {
    if (!movie) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let reelTime = 0;
    let lastMs = performance.now();
    let lastUiTick = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - lastMs) * 0.001, 0.1);
      lastMs = now;
      if (isPlayingRef.current) {
        reelTime = (reelTime + dt) % REEL_DURATION_SEC;
      }

      if (now - lastUiTick > 100) {
        lastUiTick = now;
        const pct = Math.min(100, (reelTime / REEL_DURATION_SEC) * 100);
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${pct.toFixed(1)}%`;
        }
        if (timecodeRef.current) {
          timecodeRef.current.textContent = `0:${String(Math.floor(reelTime)).padStart(2, '0')} / 0:${REEL_DURATION_SEC}`;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const t = reelTime;
      const sceneIdx = Math.floor(t / 6) % 3;
      const sceneT = (t % 6) / 6;

      // Rich Midnight Navy cinemascope background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#040813');
      grad.addColorStop(0.55, movie.posterTheme.primary);
      grad.addColorStop(1, '#060B19');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Sweeping cool anamorphic lens flare
      const bx = w * (0.2 + sceneT * 0.6);
      const by = h * (0.42 + Math.sin(t * 0.8) * 0.05);
      const flare = ctx.createRadialGradient(bx, by, 10, bx, by, w * 0.45);
      flare.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
      flare.addColorStop(0.35, 'rgba(56, 189, 248, 0.16)');
      flare.addColorStop(1, 'rgba(6, 11, 25, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);

      // Horizontal anamorphic streak
      const streak = ctx.createLinearGradient(0, by, w, by);
      streak.addColorStop(0, 'rgba(56, 189, 248, 0)');
      streak.addColorStop(0.5, 'rgba(59, 130, 246, 0.28)');
      streak.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = streak;
      ctx.fillRect(0, by - 2, w, 4);

      // Motif-specific silhouette layer
      ctx.save();
      if (movie.posterTheme.motif === 'monolith' || movie.posterTheme.motif === 'horizon') {
        ctx.fillStyle = '#050914';
        const mx = w * 0.5 + (sceneT - 0.5) * 26;
        ctx.fillRect(mx - 36, h * 0.2, 72, h * 0.65);
        ctx.fillRect(mx - 88, h * 0.33, 28, h * 0.52);
        ctx.fillRect(mx + 60, h * 0.3, 30, h * 0.55);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.fillRect(mx - 36, h * 0.2, 2.5, h * 0.65);
      } else if (movie.posterTheme.motif === 'apex' || movie.posterTheme.motif === 'noir') {
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.48)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const sx = ((t * 210 + i * 95) % (w + 160)) - 80;
          const sy = h * (0.28 + (i % 5) * 0.11);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 110, sy);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 70 + i * 42 + Math.sin(t + i) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 2.39:1 cinemascope letterbox bars
      ctx.fillStyle = '#03060F';
      ctx.fillRect(0, 0, w, 40);
      ctx.fillRect(0, h - 40, w, 40);

      // Editorial title cards across 3 acts
      const fadeAlpha =
        sceneT < 0.14 ? sceneT / 0.14 : sceneT > 0.86 ? (1 - sceneT) / 0.14 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, fadeAlpha);
      ctx.textAlign = 'center';

      if (sceneIdx === 0) {
        ctx.fillStyle = '#38BDF8';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText('UNIVERSAL CINEMAS FLAGSHIP PRESENTATION', w / 2, h * 0.39);
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '600 34px "Playfair Display", Georgia, serif';
        ctx.fillText(movie.title.toUpperCase(), w / 2, h * 0.51);
        ctx.fillStyle = 'rgba(244, 244, 245, 0.72)';
        ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`"${movie.tagline}"`, w / 2, h * 0.61);
      } else if (sceneIdx === 1) {
        ctx.fillStyle = '#38BDF8';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(`A FILM BY ${movie.director.toUpperCase()}`, w / 2, h * 0.42);
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '600 22px "Playfair Display", Georgia, serif';
        ctx.fillText(movie.cast.slice(0, 3).join('  ·  '), w / 2, h * 0.54);
      } else {
        ctx.fillStyle = '#38BDF8';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText('EXPERIENCE IT IN 64-CHANNEL DOLBY ATMOS', w / 2, h * 0.41);
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '600 28px "Playfair Display", Georgia, serif';
        ctx.fillText(movie.formats.join('  ·  '), w / 2, h * 0.53);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.fillText(`${movie.durationLabel}  ·  RATED ${movie.censorRating}`, w / 2, h * 0.62);
      }
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [movie]);

  if (!movie) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} Trailer Preview`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B19]/85 p-3 backdrop-blur-md sm:p-4"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-sky-400/20 bg-[#0D162C]/95 backdrop-blur-xl shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 border-b border-blue-400/15 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-widest text-[#38BDF8]">
              OFFICIAL THEATRICAL PREVIEW
            </p>
            <h2 className="truncate font-display text-lg font-semibold text-[#F4F4F5]">{movie.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer modal"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-blue-400/20 bg-[#060B19]/80 p-2 text-slate-300 transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-[#040813]">
          <canvas ref={canvasRef} width={960} height={540} className="block h-full w-full" />

          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-[#060B19]/95 via-[#060B19]/60 to-transparent px-4 py-2.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause trailer preview' : 'Play trailer preview'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-sky-400/25 bg-[#060B19]/80 text-[#F4F4F5] hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer sm:h-7 sm:w-7"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
              <div ref={progressBarRef} className="h-full bg-[#3B82F6]" style={{ width: '0%' }} />
            </div>
            <span ref={timecodeRef} className="font-mono-tabular text-[11px] text-slate-400">
              0:00 / 0:{REEL_DURATION_SEC}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-blue-400/15 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="max-w-lg min-w-0">
            <p className="text-xs leading-relaxed text-slate-300">{movie.synopsis}</p>
            <p className="mt-1.5 font-mono-tabular text-[11px] text-slate-400">
              {movie.genres.join(' · ')} · {movie.durationLabel} · Dir. {movie.director}
            </p>
          </div>
          {!movie.isComingSoon ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookMovie(movie.id);
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 text-xs font-semibold text-white shadow-md shadow-blue-500/25 transition-colors hover:bg-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer sm:w-auto"
            >
              <span>Book This Movie</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="inline-flex items-center justify-center rounded-lg border border-blue-400/20 bg-[#060B19]/60 px-4 py-2.5 text-xs font-medium text-slate-300 whitespace-nowrap shrink-0">
              {movie.releaseDate}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

interface MyBookingsDrawerProps {
  open: boolean;
  bookings: Booking[];
  onClose: () => void;
  onViewTicket: (booking: Booking) => void;
}

export const MyBookingsDrawer: React.FC<MyBookingsDrawerProps> = ({
  open,
  bookings,
  onClose,
  onViewTicket,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Bookings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-[#060B19]/80 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-sky-400/20 bg-[#060B19]">
        <div className="flex items-center justify-between border-b border-blue-400/15 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F4F5]">My Bookings</h2>
            <p className="text-xs text-slate-400">Saved e-tickets on this device</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Bookings drawer"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-blue-400/20 bg-[#0D162C] p-2 text-slate-300 hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {bookings.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Ticket className="h-10 w-10 text-slate-600" />
              <p className="mt-4 font-display text-lg text-[#F4F4F5]">No Bookings Yet</p>
              <p className="mt-1.5 max-w-xs text-xs text-slate-400">
                Select any film from Now Showing, choose your seat in 3D or 2D, and your boarding
                passes will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-xl border border-blue-400/15 bg-[#0D162C] p-4"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#38BDF8]">
                    <span>{bk.reference}</span>
                    <span>{formatPkr(bk.pricing.totalPkr)}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4F4F5]">
                    {bk.movieTitle}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    <span>
                      {bk.dateLabel} · {bk.showtime}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {bk.screenNumber} · Seats:{' '}
                    <span className="font-mono-tabular text-slate-200">
                      {bk.seatIds.join(', ')}
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewTicket(bk);
                    }}
                    className="mt-4 min-h-[40px] w-full rounded-lg border border-[#3B82F6]/45 bg-[#060B19] px-3 py-2 text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#2563EB]/20 cursor-pointer"
                  >
                    Open E-Ticket QR Pass
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
