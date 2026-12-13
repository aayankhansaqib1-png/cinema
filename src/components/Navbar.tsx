import React from 'react';
import { MapPin, Ticket } from 'lucide-react';
import { EMPORIUM_BRANCH } from '../data/cinemaData';
import type { AppRoute } from '../types/cinema';

interface NavbarProps {
  currentRoute: AppRoute;
  bookingsCount: number;
  onNavigateHome: (sectionId?: string) => void;
  onOpenBookings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  bookingsCount,
  onNavigateHome,
  onOpenBookings,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-sky-400/20 bg-[#060B19]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHome()}
          className="font-display text-lg font-semibold tracking-tight text-[#F4F4F5] transition-colors hover:text-[#38BDF8] whitespace-nowrap shrink-0 cursor-pointer sm:text-xl"
        >
          Universal Cinemas
        </button>

        {/* Zone 2: Concise single-line navigation + Locked Emporium Flagship location */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => onNavigateHome('now-showing')}
            className={`transition-colors hover:text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer ${
              currentRoute === 'home' ? 'text-[#F4F4F5]' : 'text-slate-400'
            }`}
          >
            Now Showing
          </button>
          <button
            type="button"
            onClick={() => onNavigateHome('experiences')}
            className="text-slate-400 transition-colors hover:text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Experiences
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap shrink-0">
            <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>{EMPORIUM_BRANCH.name}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono-tabular text-slate-400">
              {EMPORIUM_BRANCH.screensCount} Screens
            </span>
          </span>
        </nav>

        {/* Zone 3: Single primary header action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBookings}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-400/20 bg-[#0D162C] px-3.5 py-2 text-xs font-semibold text-[#F4F4F5] transition-all duration-200 cinema-ease hover:border-[#3B82F6] hover:text-[#38BDF8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Ticket className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>My Bookings</span>
            {bookingsCount > 0 && (
              <span className="font-mono-tabular text-[11px] text-[#38BDF8]">
                ({bookingsCount})
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
