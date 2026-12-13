import React, { useState } from 'react';
import type { Movie } from '../types/cinema';

interface PosterVisualProps {
  movie: Movie;
  className?: string;
}

export const PosterVisual: React.FC<PosterVisualProps> = ({ movie, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (movie.posterImage && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0D162C] ${className}`}>
        <img
          src={movie.posterImage}
          alt={`${movie.title} theatrical poster`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 cinema-ease group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B19]/90 via-transparent to-transparent opacity-80" />
      </div>
    );
  }

  // Bespoke SVG key-art fallback & editorial artwork for 6th+ titles
  const { primary, secondary, accent, motif } = movie.posterTheme;
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 28%, ${primary} 0%, ${secondary} 78%)`,
      }}
    >
      <svg
        viewBox="0 0 300 400"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-65"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`grad-${movie.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.05" />
          </linearGradient>
        </defs>
        {motif === 'horizon' && (
          <>
            <circle cx="150" cy="118" r="46" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
            <path
              d="M0 320 L78 210 L132 252 L195 162 L255 244 L300 205 L300 400 L0 400 Z"
              fill={`url(#grad-${movie.id})`}
            />
            <path
              d="M195 162 L176 238 L218 228 Z"
              fill={accent}
              fillOpacity="0.18"
            />
          </>
        )}
        {motif === 'monolith' && (
          <>
            <circle cx="150" cy="130" r="64" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="1" />
            <rect x="134" y="96" width="32" height="190" fill="#060B19" stroke={accent} strokeOpacity="0.4" />
            <path d="M0 310 Q150 280 300 315 L300 400 L0 400 Z" fill={`url(#grad-${movie.id})`} />
          </>
        )}
        {motif === 'symphony' && (
          <>
            <ellipse cx="150" cy="145" rx="70" ry="70" fill={`url(#grad-${movie.id})`} />
            <path d="M60 320 Q150 245 240 320" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />
            <line x1="150" y1="30" x2="150" y2="290" stroke={accent} strokeOpacity="0.2" strokeWidth="1" />
          </>
        )}
        {(motif === 'apex' || motif === 'noir' || motif === 'abyss') && (
          <>
            <line x1="40" y1="360" x2="145" y2="110" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
            <line x1="260" y1="360" x2="155" y2="110" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="150" cy="135" r="36" fill={`url(#grad-${movie.id})`} />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium tracking-wider text-slate-400">
        <span>UNIVERSAL PICTURES</span>
        <span className="font-mono-tabular text-[#38BDF8]">{movie.censorRating}</span>
      </div>

      <div className="relative z-10 mt-auto pt-12">
        <p className="text-xs italic text-slate-300/90">{movie.tagline}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-[#F4F4F5]">
          {movie.title}
        </h3>
        <p className="mt-2 text-xs text-slate-400">Dir. {movie.director}</p>
      </div>
    </div>
  );
};
