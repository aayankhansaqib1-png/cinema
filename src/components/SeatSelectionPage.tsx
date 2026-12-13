import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Grid2x2,
  Map as MapIcon,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-react';
import { SCREEN_SPECS } from '../data/cinemaData';
import type { Movie, Seat, SeatViewMode, Showtime } from '../types/cinema';
import { formatPkr, getComfortLabel, getSeatZoneInfo } from '../utils/cinemaEngine';
import { Cinema3DViewport } from './Cinema3DViewport';

interface SeatSelectionPageProps {
  movie: Movie;
  showtime: Showtime;
  dateLabel: string;
  seats: Seat[];
  selectedSeatIds: string[];
  activeSeatId: string;
  viewMode: SeatViewMode;
  onChangeViewMode: (mode: SeatViewMode) => void;
  onToggleSeat: (seatId: string) => void;
  onFocusSeat: (seatId: string) => void;
  onBackToDetails: () => void;
  onConfirmSeats: () => void;
}

export const SeatSelectionPage: React.FC<SeatSelectionPageProps> = ({
  movie,
  showtime,
  dateLabel,
  seats,
  selectedSeatIds,
  activeSeatId,
  viewMode,
  onChangeViewMode,
  onToggleSeat,
  onFocusSeat,
  onBackToDetails,
  onConfirmSeats,
}) => {
  const spec = SCREEN_SPECS[showtime.screenId];
  const [miniMapOpen, setMiniMapOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [zeroSeatPrompt, setZeroSeatPrompt] = useState(false);

  const seatMap = useMemo(() => {
    const map = new Map<string, Seat>();
    seats.forEach((s) => map.set(s.id, s));
    return map;
  }, [seats]);

  const activeSeat = useMemo(
    () => seatMap.get(activeSeatId) ?? seats[0],
    [seatMap, activeSeatId, seats],
  );

  const inspected2DSeat = useMemo(() => {
    const id = hoveredSeatId ?? activeSeatId;
    return seatMap.get(id) ?? activeSeat;
  }, [hoveredSeatId, activeSeatId, seatMap, activeSeat]);

  const rowsGrouped = useMemo(() => {
    const map = new Map<string, Seat[]>();
    seats.forEach((seat) => {
      const list = map.get(seat.row) ?? [];
      list.push(seat);
      map.set(seat.row, list);
    });
    return Array.from(map.entries());
  }, [seats]);

  const subtotalPkr = useMemo(
    () =>
      selectedSeatIds.reduce((sum, id) => {
        const seat = seatMap.get(id);
        if (seat) return sum + seat.pricePkr;
        const rowLetter = id.replace(/\d+/g, '');
        const seatNum = parseInt(id.replace(/\D+/g, ''), 10) || 1;
        return sum + getSeatZoneInfo(rowLetter, seatNum, spec).pricePkr;
      }, 0),
    [selectedSeatIds, seatMap, spec],
  );

  const isActiveSelected = activeSeat ? selectedSeatIds.includes(activeSeat.id) : false;

  const sightlinePresets = useMemo(() => {
    const centerNum = Math.ceil(spec.seatsPerRow / 2);
    const frontRowLetter = 'B';
    const sweetMidIdx = Math.floor(spec.sweetSpotRows.length / 2);
    const sweetRowLetter = spec.sweetSpotRows[sweetMidIdx] ?? spec.sweetSpotRows[0] ?? 'C';
    const rearRowLetter = String.fromCharCode(65 + spec.rowsCount - 1);

    const resolveSeatId = (rowLetter: string) => {
      const exact = seats.find((s) => s.row === rowLetter && s.number === centerNum);
      if (exact) return exact.id;
      const fallback = seats.find((s) => s.row === rowLetter);
      return fallback?.id ?? activeSeat.id;
    };

    return [
      {
        key: 'front',
        label: `Front Row (Row ${frontRowLetter})`,
        mobileLabel: `Front (${frontRowLetter})`,
        shortRow: frontRowLetter,
        seatId: resolveSeatId(frontRowLetter),
      },
      {
        key: 'sweet',
        label: `Director's Sweet Spot (Row ${sweetRowLetter})`,
        mobileLabel: `Sweet Spot (${sweetRowLetter})`,
        shortRow: sweetRowLetter,
        seatId: resolveSeatId(sweetRowLetter),
      },
      {
        key: 'rear',
        label: `Rear Upper (Row ${rearRowLetter})`,
        mobileLabel: `Rear (${rearRowLetter})`,
        shortRow: rearRowLetter,
        seatId: resolveSeatId(rearRowLetter),
      },
    ];
  }, [spec, seats, activeSeat.id]);

  const handleAttemptConfirm = () => {
    if (selectedSeatIds.length === 0) {
      setZeroSeatPrompt(true);
      return;
    }
    setZeroSeatPrompt(false);
    onConfirmSeats();
  };

  const handleToggleWithPromptReset = (seatId: string) => {
    setZeroSeatPrompt(false);
    onToggleSeat(seatId);
  };

  const handle3DSeatClick = (seatId: string) => {
    onFocusSeat(seatId);
  };

  const handleMiniMapSeatClick = (seat: Seat) => {
    onFocusSeat(seat.id);
    if (!seat.occupied) {
      setZeroSeatPrompt(false);
      onToggleSeat(seat.id);
    }
  };

  const handle2DSeatClick = (seat: Seat) => {
    onFocusSeat(seat.id);
    if (!seat.occupied) {
      setZeroSeatPrompt(false);
      onToggleSeat(seat.id);
    }
  };

  const wingBlockSummary = useMemo(() => {
    const [a1, a2] = spec.aislesAfterSeats;
    if (a1 && a2) {
      return `${a1} Left · ${a2 - a1} Center · ${spec.seatsPerRow - a2} Right`;
    }
    return `${spec.seatsPerRow} Seats / Row`;
  }, [spec]);

  const isVipTier = spec.tier === 'platinum-vip';

  return (
    <main className="flex flex-col bg-[#060B19]">
      {/* SUB-HEADER WITH INSTANT DUAL-MODE SWITCHER */}
      <div className="border-b border-blue-400/15 bg-[#0D162C]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-3.5 py-2.5 sm:px-6 sm:py-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onBackToDetails}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-blue-400/20 bg-[#060B19] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Showtimes</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h1 className="truncate font-display text-base font-semibold text-[#F4F4F5] sm:text-xl">
                  {movie.title}
                </h1>
                {spec.hasInSeatDining && (
                  <span className="hidden items-center gap-1 text-[11px] font-medium text-[#E2E8F0] whitespace-nowrap sm:inline-flex">
                    <UtensilsCrossed className="h-3 w-3 text-[#38BDF8]" />
                    In-Seat Dining
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-400 sm:text-xs">
                {spec.screenNumber} — {spec.name} · {spec.totalSeats} Seats · {dateLabel} ·{' '}
                <span className="font-mono-tabular text-[#38BDF8]">{showtime.time}</span>
              </p>
            </div>
          </div>

          {/* Instant Mode Switcher */}
          <div
            role="tablist"
            aria-label="Seat Selection View Mode"
            className="grid w-full grid-cols-2 rounded-lg border border-blue-400/20 bg-[#060B19] p-1 sm:inline-flex sm:w-auto sm:self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '3d'}
              onClick={() => onChangeViewMode('3d')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer sm:gap-2 sm:px-3.5 sm:py-2 ${
                viewMode === '3d'
                  ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-300 hover:text-[#F4F4F5]'
              }`}
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">3D Seat View</span>
              <span className="hidden sm:inline">Interactive 3D Seat View</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '2d'}
              onClick={() => onChangeViewMode('2d')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer sm:gap-2 sm:px-3.5 sm:py-2 ${
                viewMode === '2d'
                  ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-300 hover:text-[#F4F4F5]'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">2D Quick-Book</span>
              <span className="hidden sm:inline">Classic 2D Quick-Book</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODE A: INTERACTIVE 3D FIRST-PERSON SIGHTLINE ENGINE */}
      {viewMode === '3d' ? (
        <section className="relative h-[calc(100dvh-11.6rem)] min-h-[460px] w-full overflow-hidden overscroll-none bg-[#050914] lg:h-[calc(100vh-8.5rem)] lg:min-h-[580px]">
          {/* Dedicated isolated WebGL mount (touch-action: none enforced on canvas & wrapper) */}
          <Cinema3DViewport
            screenId={showtime.screenId}
            movie={movie}
            seats={seats}
            activeSeatId={activeSeat.id}
            selectedSeatIds={selectedSeatIds}
            recenterSignal={recenterSignal}
            onFocusSeat={handle3DSeatClick}
          />

          {/* MOBILE TOP BAR: Compact single-row sightline pills + Recenter (keeps upper screen clear) */}
          <div className="pointer-events-none absolute left-3 top-2.5 right-3 z-10 flex items-center justify-between gap-2 lg:hidden">
            <div
              role="group"
              aria-label="Compare Sightline"
              className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar rounded-lg border border-sky-400/20 bg-[#060B19]/80 p-1 backdrop-blur-xl"
            >
              {sightlinePresets.map((preset) => {
                const isPresetActive = activeSeat.row === preset.shortRow;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => onFocusSeat(preset.seatId)}
                    className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPresetActive
                        ? 'bg-[#2563EB] text-white font-semibold shadow-sm shadow-blue-500/25'
                        : 'text-slate-300 hover:bg-blue-400/10 hover:text-[#F4F4F5]'
                    }`}
                  >
                    {preset.mobileLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRecenterSignal((n) => n + 1)}
              aria-label="Recenter 3D view"
              className="pointer-events-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/20 bg-[#060B19]/80 text-[#F4F4F5] backdrop-blur-xl transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* DESKTOP TOP BAR: Drag Hint, Compare Sightline Quick-Pill & Recenter */}
          <div className="pointer-events-none absolute left-6 top-4 right-6 z-10 hidden flex-wrap items-center justify-between gap-2.5 lg:flex">
            <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-sky-400/20 bg-[#060B19]/80 px-3 py-2 text-xs text-slate-300 backdrop-blur-xl">
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span className="hidden xl:inline">Drag to look (±22°) · Click any seat in hall or map</span>
              <span className="xl:hidden">Drag to look (±22°)</span>
            </div>

            <div
              role="group"
              aria-label="Compare Sightline"
              className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-sky-400/20 bg-[#060B19]/80 p-1 backdrop-blur-xl"
            >
              <span className="hidden px-2 text-[10px] font-semibold tracking-wider text-[#38BDF8] sm:inline">
                COMPARE SIGHTLINE
              </span>
              {sightlinePresets.map((preset) => {
                const isPresetActive = activeSeat.row === preset.shortRow;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => onFocusSeat(preset.seatId)}
                    className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isPresetActive
                        ? 'bg-[#2563EB] text-white font-semibold shadow-sm shadow-blue-500/25'
                        : 'text-slate-300 hover:bg-blue-400/10 hover:text-[#F4F4F5]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRecenterSignal((n) => n + 1)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-sky-400/20 bg-[#060B19]/80 px-3.5 py-2 text-xs font-medium text-[#F4F4F5] backdrop-blur-xl transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Recenter View</span>
            </button>
          </div>

          {/* MOBILE COLLAPSIBLE FROSTED-GLASS BOTTOM SHEET + STICKY CONFIRM BAR */}
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-2xl border-t border-sky-400/20 bg-[#060B19]/90 backdrop-blur-xl shadow-[0_-16px_40px_rgba(0,0,0,0.6)] lg:hidden">
            {/* Subtle drag indicator & Seat Details Summary Row */}
            <div className="px-3.5 pb-2.5 pt-2">
              <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-slate-600/70" aria-hidden="true" />

              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider">
                    <span className={isVipTier ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'}>
                      {activeSeat.tierName.toUpperCase()}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="font-mono-tabular text-[#38BDF8]">
                      {formatPkr(activeSeat.pricePkr)}
                    </span>
                  </div>
                  <h2 className="mt-0.5 font-display text-base font-semibold leading-tight text-[#F4F4F5] whitespace-nowrap">
                    Row {activeSeat.row}, {spec.isTwinPod ? `Pod ${activeSeat.number}` : `Seat ${activeSeat.number}`}
                  </h2>
                  <p className="mt-0.5 truncate font-mono-tabular text-[11px] text-slate-400">
                    {getComfortLabel(activeSeat.comfortScore)} · {activeSeat.distanceMeters.toFixed(1)}m
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={activeSeat.occupied}
                    onClick={() => handleToggleWithPromptReset(activeSeat.id)}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                      activeSeat.occupied
                        ? 'border border-rose-500/30 bg-rose-950/60 text-rose-200'
                        : isActiveSelected
                          ? 'border border-[#38BDF8] bg-[#2563EB]/25 text-[#38BDF8]'
                          : 'border border-[#3B82F6]/60 bg-[#2563EB]/20 text-sky-100'
                    }`}
                  >
                    {activeSeat.occupied ? 'Taken' : isActiveSelected ? `Remove ${activeSeat.id}` : `Add ${activeSeat.id}`}
                  </button>

                  <button
                    type="button"
                    aria-expanded={mobileSheetOpen}
                    onClick={() => setMobileSheetOpen((o) => !o)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mobileSheetOpen
                        ? 'border-[#38BDF8] bg-[#2563EB]/20 text-[#38BDF8]'
                        : 'border-sky-400/20 bg-[#0D162C]/90 text-[#F4F4F5]'
                    }`}
                  >
                    <MapIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>Seat Map</span>
                    {mobileSheetOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    ) : (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Collapsible Mini Seat Map Body */}
            {mobileSheetOpen && (
              <div className="max-h-[36vh] overflow-y-auto border-t border-blue-400/15 px-3.5 pb-3 pt-2.5">
                {selectedSeatIds.length > 0 && (
                  <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <span className="text-[10px] font-medium tracking-wider text-slate-400 shrink-0">
                      SELECTED:
                    </span>
                    {selectedSeatIds.map((id) => {
                      const isPreviewingThis = id === activeSeat.id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onFocusSeat(id)}
                          className={`rounded px-2 py-0.5 font-mono-tabular text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            isPreviewingThis
                              ? 'bg-[#38BDF8] text-[#060B19]'
                              : 'border border-sky-400/40 bg-[#2563EB]/20 text-[#38BDF8]'
                          }`}
                        >
                          {id}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mb-2 text-center">
                  <div
                    className={`mx-auto h-1 w-4/5 ${
                      spec.isCurvedScreen ? 'rounded-t-full' : 'rounded-full'
                    } bg-gradient-to-r from-transparent via-[#38BDF8]/80 to-transparent`}
                  />
                  <span className="mt-1 block text-[10px] tracking-widest text-slate-400">
                    {spec.screenNumber.toUpperCase()} · {spec.name} SCREEN
                  </span>
                </div>

                <div className="overflow-x-auto overscroll-x-contain pb-1">
                  <div className="mx-auto flex w-max flex-col items-center gap-1">
                    {rowsGrouped.map(([rowLetter, rowSeats]) => (
                      <div key={rowLetter} className="flex items-center gap-1">
                        <span className="w-3.5 text-right font-mono-tabular text-[10px] text-slate-500 shrink-0">
                          {rowLetter}
                        </span>
                        <div className="flex items-center gap-1">
                          {rowSeats.map((seat) => {
                            const isSelected = selectedSeatIds.includes(seat.id);
                            const isFocused = activeSeat.id === seat.id;
                            const hasAisleAfter = spec.aislesAfterSeats.includes(seat.number);
                            const hasPodGapAfter =
                              spec.isTwinPod &&
                              !hasAisleAfter &&
                              seat.number % 2 === 0 &&
                              seat.number < spec.seatsPerRow;
                            return (
                              <React.Fragment key={seat.id}>
                                <button
                                  type="button"
                                  aria-label={`Jump to seat ${seat.id}`}
                                  onClick={() => handleMiniMapSeatClick(seat)}
                                  className={`${
                                    spec.isTwinPod
                                      ? 'h-6 w-7 min-h-[24px] min-w-[28px]'
                                      : 'h-5 w-5 min-h-[20px] min-w-[20px]'
                                  } shrink-0 rounded-[3px] transition-transform cursor-pointer ${
                                    isFocused
                                      ? 'ring-2 ring-[#38BDF8] ring-offset-1 ring-offset-[#060B19]'
                                      : ''
                                  } ${
                                    seat.occupied
                                      ? 'bg-rose-900/75'
                                      : isSelected
                                        ? 'bg-[#2563EB]'
                                        : seat.isPrimeZone
                                          ? isVipTier
                                            ? 'bg-slate-600 ring-1 ring-[#E2E8F0]/60'
                                            : 'bg-slate-600 ring-1 ring-[#38BDF8]/55'
                                          : 'bg-slate-800'
                                  }`}
                                />
                                {hasAisleAfter && <span className="w-2.5 shrink-0" aria-hidden="true" />}
                                {hasPodGapAfter && <span className="w-1.5 shrink-0" aria-hidden="true" />}
                              </React.Fragment>
                            );
                          })}
                        </div>
                        <span className="w-3.5 font-mono-tabular text-[10px] text-slate-500 shrink-0">
                          {rowLetter}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-slate-800" /> {spec.standardZoneLabel}
                  </span>
                  {spec.primeZone && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`h-2 w-2 rounded-xs bg-slate-600 ring-1 ${
                          isVipTier ? 'ring-[#E2E8F0]/70' : 'ring-[#38BDF8]/65'
                        }`}
                      />{' '}
                      {spec.primeZone.label}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-[#2563EB]" /> Selected
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-rose-900/75" /> Occupied
                  </span>
                </div>
              </div>
            )}

            {/* Sticky Bottom Confirm Seats Bar */}
            <div className="border-t border-blue-400/15 bg-[#060B19]/95 px-3.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              {zeroSeatPrompt && selectedSeatIds.length === 0 && (
                <p role="status" className="mb-2 text-[11px] font-medium text-[#E11D48]">
                  Tap Add {activeSeat.id} or open Seat Map to choose at least 1 seat.
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-mono-tabular text-sm font-semibold text-[#F4F4F5]">
                    {selectedSeatIds.length > 0 ? formatPkr(subtotalPkr) : 'No seats selected'}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {selectedSeatIds.length > 0
                      ? `${selectedSeatIds.length} Seat${selectedSeatIds.length === 1 ? '' : 's'} · ${selectedSeatIds.join(', ')}`
                      : 'Drag view above · Tap Seat Map to pick'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAttemptConfirm}
                  className={`min-h-[44px] rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedSeatIds.length === 0
                      ? 'border border-blue-400/25 bg-[#0D162C] text-slate-200 hover:border-[#38BDF8]'
                      : 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25 hover:bg-[#3B82F6]'
                  }`}
                >
                  Confirm Seats{selectedSeatIds.length > 0 ? ` (${selectedSeatIds.length})` : ''}
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP BOTTOM HUD: Floating Seat Telemetry + Collapsible Mini Seat Map */}
          <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-10 hidden flex-row items-end justify-between gap-3 lg:flex">
            <div className="pointer-events-auto w-full max-w-md rounded-xl border border-sky-400/20 bg-[#060B19]/80 p-5 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p
                    className={`text-[11px] font-medium tracking-wider ${
                      isVipTier ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {activeSeat.tierName.toUpperCase()}
                  </p>
                  <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#F4F4F5]">
                    Row {activeSeat.row} · {spec.isTwinPod ? `Pod ${activeSeat.number}` : `Seat ${activeSeat.number}`}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="font-mono-tabular text-base font-semibold text-[#38BDF8]">
                    {formatPkr(activeSeat.pricePkr)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {activeSeat.occupied ? 'Occupied' : isActiveSelected ? 'In Your Selection' : 'Available'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-blue-400/15 pt-3 text-xs">
                <div>
                  <span className="block text-slate-400">Comfort Score</span>
                  <span className="mt-0.5 block font-mono-tabular font-semibold text-[#F4F4F5]">
                    {getComfortLabel(activeSeat.comfortScore)}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Distance</span>
                  <span className="mt-0.5 block font-mono-tabular font-semibold text-[#F4F4F5]">
                    {activeSeat.distanceMeters.toFixed(1)}m
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">View Pitch</span>
                  <span className="mt-0.5 block font-mono-tabular font-semibold text-[#F4F4F5]">
                    {activeSeat.pitchDeg > 0 ? `+${activeSeat.pitchDeg}°` : `${activeSeat.pitchDeg}°`}
                  </span>
                </div>
              </div>

              {selectedSeatIds.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-blue-400/15 pt-3">
                  <span className="mr-1 text-[10px] font-medium tracking-wider text-slate-400">
                    PREVIEW SELECTED:
                  </span>
                  {selectedSeatIds.map((id) => {
                    const isPreviewingThis = id === activeSeat.id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onFocusSeat(id)}
                        className={`rounded px-2 py-0.5 font-mono-tabular text-[11px] font-semibold transition-colors cursor-pointer ${
                          isPreviewingThis
                            ? 'bg-[#38BDF8] text-[#060B19]'
                            : 'border border-sky-400/40 bg-[#2563EB]/20 text-[#38BDF8] hover:bg-[#2563EB]/35'
                        }`}
                      >
                        {id}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={activeSeat.occupied}
                  onClick={() => handleToggleWithPromptReset(activeSeat.id)}
                  className={`flex-1 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                    activeSeat.occupied
                      ? 'border border-rose-500/30 bg-rose-950/50 text-rose-200'
                      : isActiveSelected
                        ? 'border border-[#38BDF8] bg-[#2563EB]/20 text-[#38BDF8] hover:bg-[#2563EB]/35'
                        : 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25 hover:bg-[#3B82F6]'
                  }`}
                >
                  {activeSeat.occupied
                    ? `Seat ${activeSeat.id} Occupied`
                    : isActiveSelected
                      ? `Remove Seat ${activeSeat.id}`
                      : `Select Seat ${activeSeat.id}`}
                </button>

                <button
                  type="button"
                  onClick={handleAttemptConfirm}
                  className={`rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedSeatIds.length === 0
                      ? 'border border-blue-400/20 bg-[#0D162C]/90 text-slate-300 hover:border-[#38BDF8]'
                      : 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25 hover:bg-[#3B82F6]'
                  }`}
                >
                  Confirm ({selectedSeatIds.length}) · {formatPkr(subtotalPkr)}
                </button>
              </div>

              {zeroSeatPrompt && selectedSeatIds.length === 0 && (
                <p role="status" className="mt-2.5 text-[11px] font-medium text-[#E11D48]">
                  Select at least 1 available seat above or on the mini map to continue.
                </p>
              )}
            </div>

            {/* Bottom-Right Collapsible Mini Seat Map Drawer */}
            <div className="pointer-events-auto w-full max-w-sm rounded-xl border border-sky-400/20 bg-[#060B19]/80 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setMiniMapOpen((o) => !o)}
                className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-[#F4F4F5] cursor-pointer"
              >
                <span>
                  Mini Seat Map ·{' '}
                  <span className="font-mono-tabular text-[#38BDF8]">
                    {selectedSeatIds.length > 0 ? selectedSeatIds.join(', ') : 'None selected'}
                  </span>
                </span>
                {miniMapOpen ? (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {miniMapOpen && (
                <div className="border-t border-blue-400/15 px-4 pb-4 pt-3">
                  <div className="mb-2.5 text-center">
                    <div
                      className={`mx-auto h-1 w-4/5 ${
                        spec.isCurvedScreen ? 'rounded-t-full' : 'rounded-full'
                      } bg-gradient-to-r from-transparent via-[#38BDF8]/80 to-transparent`}
                    />
                    <span className="mt-1 block text-[10px] tracking-widest text-slate-400">
                      {spec.screenNumber.toUpperCase()} · {spec.name} SCREEN
                    </span>
                  </div>

                  <div
                    className={`max-h-60 overflow-y-auto pr-1 ${
                      spec.rowsCount >= 14 ? 'space-y-[3px]' : 'space-y-1'
                    }`}
                  >
                    {rowsGrouped.map(([rowLetter, rowSeats]) => (
                      <div key={rowLetter} className="flex items-center justify-center gap-1">
                        <span className="w-3.5 text-right font-mono-tabular text-[10px] text-slate-500">
                          {rowLetter}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {rowSeats.map((seat) => {
                            const isSelected = selectedSeatIds.includes(seat.id);
                            const isFocused = activeSeat.id === seat.id;
                            const hasAisleAfter = spec.aislesAfterSeats.includes(seat.number);
                            const hasPodGapAfter =
                              spec.isTwinPod &&
                              !hasAisleAfter &&
                              seat.number % 2 === 0 &&
                              seat.number < spec.seatsPerRow;
                            return (
                              <React.Fragment key={seat.id}>
                                <button
                                  type="button"
                                  title={`${seat.id} · ${seat.occupied ? 'Occupied' : `${seat.zoneLabel} (${formatPkr(seat.pricePkr)})`}`}
                                  aria-label={`Jump to seat ${seat.id}`}
                                  onClick={() => handleMiniMapSeatClick(seat)}
                                  className={`${
                                    spec.isTwinPod
                                      ? 'h-3.5 w-4'
                                      : spec.rowsCount >= 14
                                        ? 'h-2.5 w-2.5'
                                        : 'h-3.5 w-2.5'
                                  } rounded-[2px] transition-transform hover:scale-125 cursor-pointer ${
                                    isFocused
                                      ? 'ring-2 ring-[#38BDF8] ring-offset-1 ring-offset-[#060B19] scale-110'
                                      : ''
                                  } ${
                                    seat.occupied
                                      ? 'bg-rose-900/75'
                                      : isSelected
                                        ? 'bg-[#2563EB]'
                                        : seat.isPrimeZone
                                          ? isVipTier
                                            ? 'bg-slate-600 ring-1 ring-[#E2E8F0]/60'
                                            : 'bg-slate-600 ring-1 ring-[#38BDF8]/55'
                                          : 'bg-slate-800'
                                  }`}
                                />
                                {hasAisleAfter && <span className="w-2" aria-hidden="true" />}
                                {hasPodGapAfter && <span className="w-1" aria-hidden="true" />}
                              </React.Fragment>
                            );
                          })}
                        </div>
                        <span className="w-3.5 font-mono-tabular text-[10px] text-slate-500">
                          {rowLetter}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-xs bg-slate-800" /> {spec.standardZoneLabel}
                    </span>
                    {spec.primeZone && (
                      <span className="inline-flex items-center gap-1">
                        <span
                          className={`h-2 w-2 rounded-xs bg-slate-600 ring-1 ${
                            isVipTier ? 'ring-[#E2E8F0]/70' : 'ring-[#38BDF8]/65'
                          }`}
                        />{' '}
                        {spec.primeZone.label}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-xs bg-[#2563EB]" /> Selected
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-xs bg-rose-900/75" /> Occupied
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* MODE B: CLASSIC 2D QUICK-BOOK SEAT MAP */
        <section className="mx-auto w-full max-w-6xl px-3.5 pb-24 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:py-7">
          <div className="rounded-2xl border border-blue-400/15 bg-[#0D162C] p-4 sm:p-6">
            {/* Screen Arc & Auditorium Spec */}
            <div className="mx-auto max-w-2xl text-center">
              <div
                className={`mx-auto h-2.5 w-full ${
                  spec.isCurvedScreen ? 'rounded-t-[50%]' : 'rounded-sm'
                } bg-gradient-to-r from-slate-700 via-[#38BDF8] to-slate-700 shadow-[0_6px_28px_rgba(56,189,248,0.28)]`}
              />
              <p className="mt-2.5 font-mono-tabular text-[11px] tracking-widest text-slate-300">
                {spec.screenNumber.toUpperCase()} · {spec.name}{' '}
                {spec.isCurvedScreen ? 'CURVED WALL SCREEN' : 'SCREEN'} ·{' '}
                {spec.screenWidthMeters}m × {spec.screenHeightMeters}m
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {spec.rowsCount} Rows (A–{String.fromCharCode(64 + spec.rowsCount)}) · {wingBlockSummary} · {spec.totalSeats} Seats
              </p>
            </div>

            {/* Dynamic Zone Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-300 sm:mt-5 sm:gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border border-blue-400/25 bg-[#0A1226]" />
                {spec.standardZoneLabel} ({formatPkr(spec.standardPricePkr)})
              </span>
              {spec.primeZone && (
                <span className="inline-flex items-center gap-2">
                  <span
                    className={`h-3.5 w-3.5 rounded border ${
                      isVipTier
                        ? 'border-[#E2E8F0]/55 bg-[#121D35]'
                        : 'border-[#38BDF8]/65 bg-[#0E203F]'
                    }`}
                  />
                  {spec.primeZone.label} ({formatPkr(spec.primeZone.pricePkr)})
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded bg-[#2563EB]" />
                Selected
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border border-rose-500/30 bg-rose-950/90" />
                Occupied
              </span>
            </div>

            {spec.seatsPerRow >= 14 && (
              <p className="mt-3 text-center text-[11px] text-slate-400 sm:hidden">
                Swipe horizontally to view all {spec.seatsPerRow} seats per row
              </p>
            )}

            {/* Stadium / Twin-Pod Seat Grid (Horizontal scroll container with 28px+ touch targets) */}
            <div className="mt-4 overflow-x-auto overscroll-x-contain pb-3 sm:mt-5">
              <div
                className={`mx-auto flex w-max flex-col items-center px-1 ${
                  spec.rowsCount >= 14 ? 'gap-1.5' : 'gap-2'
                }`}
              >
                {rowsGrouped.map(([rowLetter, rowSeats]) => (
                  <div key={rowLetter} className="flex items-center gap-2.5 sm:gap-3">
                    <span className="w-4 text-right font-mono-tabular text-xs font-semibold text-slate-500 shrink-0 sm:w-5">
                      {rowLetter}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {rowSeats.map((seat) => {
                        const isSelected = selectedSeatIds.includes(seat.id);
                        const hasAisleAfter = spec.aislesAfterSeats.includes(seat.number);
                        const hasPodGapAfter =
                          spec.isTwinPod &&
                          !hasAisleAfter &&
                          seat.number % 2 === 0 &&
                          seat.number < spec.seatsPerRow;
                        const isLeftOfTwinTable = spec.isTwinPod && seat.number % 2 === 1;

                        return (
                          <React.Fragment key={seat.id}>
                            <button
                              type="button"
                              disabled={seat.occupied}
                              onMouseEnter={() => setHoveredSeatId(seat.id)}
                              onClick={() => handle2DSeatClick(seat)}
                              aria-label={`Row ${seat.row} ${spec.isTwinPod ? 'Pod' : 'Seat'} ${seat.number}, ${
                                seat.occupied
                                  ? 'Occupied'
                                  : isSelected
                                    ? 'Selected'
                                    : `${seat.zoneLabel} Available`
                              }`}
                              className={`relative flex shrink-0 items-center justify-center rounded-md border font-mono-tabular text-[11px] font-medium transition-all duration-150 cursor-pointer disabled:cursor-not-allowed ${
                                spec.isTwinPod
                                  ? 'min-h-[40px] min-w-[44px] h-10 w-12 sm:h-11 sm:w-14'
                                  : 'min-h-[28px] min-w-[28px] h-7 w-7 sm:h-8 sm:w-8'
                              } ${
                                seat.occupied
                                  ? 'border-rose-500/20 bg-rose-950/70 text-rose-300/35'
                                  : isSelected
                                    ? 'border-[#3B82F6] bg-[#2563EB] text-white font-semibold shadow-sm shadow-blue-500/25'
                                    : seat.isPrimeZone
                                      ? isVipTier
                                        ? 'border-[#E2E8F0]/45 bg-[#121D35] text-[#E2E8F0] hover:border-[#E2E8F0]'
                                        : 'border-[#38BDF8]/55 bg-[#0E203F] text-sky-100 hover:border-[#38BDF8]'
                                      : isVipTier
                                        ? 'border-blue-400/25 bg-[#0A1226] text-[#E2E8F0] hover:border-[#E2E8F0]/70'
                                        : 'border-blue-400/20 bg-[#0A1226] text-slate-300 hover:border-[#38BDF8]/70'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <span>{seat.number}</span>
                              )}
                            </button>

                            {/* Sleek side table + ice-blue accent lamp indicator between each paired twin pod */}
                            {isLeftOfTwinTable && (
                              <span
                                title="Slate side table & platinum accent lamp"
                                aria-hidden="true"
                                className="flex h-6 w-2.5 shrink-0 items-center justify-center rounded-sm bg-[#121C30] border border-[#E2E8F0]/30"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-[#7DD3FC]" />
                              </span>
                            )}

                            {hasAisleAfter && (
                              <span
                                className={spec.isTwinPod ? 'w-6 shrink-0 sm:w-8' : 'w-4 shrink-0 sm:w-6'}
                                aria-hidden="true"
                              />
                            )}
                            {hasPodGapAfter && <span className="w-3 shrink-0 sm:w-4" aria-hidden="true" />}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <span className="w-4 font-mono-tabular text-xs font-semibold text-slate-500 shrink-0 sm:w-5">
                      {rowLetter}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Seat Inspector + 3D Peek + Desktop Confirm Bar */}
            <div className="mt-5 flex flex-col gap-4 border-t border-blue-400/15 pt-5 lg:mt-6 lg:flex-row lg:items-center lg:justify-between lg:pt-6">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">
                    Inspected:{' '}
                    <span className="font-mono-tabular font-semibold text-[#F4F4F5]">
                      Row {inspected2DSeat.row} · {spec.isTwinPod ? 'Pod' : 'Seat'} {inspected2DSeat.number}
                    </span>{' '}
                    · {inspected2DSeat.zoneLabel} ({formatPkr(inspected2DSeat.pricePkr)}) ·{' '}
                    {getComfortLabel(inspected2DSeat.comfortScore)} ·{' '}
                    {inspected2DSeat.distanceMeters.toFixed(1)}m
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Selected:{' '}
                    <span className="font-mono-tabular font-semibold text-[#38BDF8]">
                      {selectedSeatIds.length > 0 ? selectedSeatIds.join(', ') : 'No seats selected'}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onFocusSeat(inspected2DSeat.id);
                    onChangeViewMode('3d');
                  }}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/45 bg-[#060B19] px-3.5 py-2 text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#2563EB]/15 sm:w-auto cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview 3D View from {inspected2DSeat.id}</span>
                </button>
              </div>

              {/* Desktop Confirm Action */}
              <div className="hidden flex-col items-end gap-2 lg:flex">
                <div className="flex items-center justify-end gap-5">
                  <div className="text-right">
                    <span className="block text-xs text-slate-400">
                      {selectedSeatIds.length} Seat{selectedSeatIds.length === 1 ? '' : 's'}
                    </span>
                    <span className="font-mono-tabular text-lg font-semibold text-[#F4F4F5]">
                      {formatPkr(subtotalPkr)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAttemptConfirm}
                    className={`rounded-lg px-6 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                      selectedSeatIds.length === 0
                        ? 'border border-blue-400/20 bg-[#060B19] text-slate-300 hover:border-[#38BDF8]'
                        : 'bg-[#2563EB] text-white shadow-lg shadow-blue-500/25 hover:bg-[#3B82F6]'
                    }`}
                  >
                    Confirm Seat(s)
                  </button>
                </div>

                {zeroSeatPrompt && selectedSeatIds.length === 0 && (
                  <p role="status" className="text-xs font-medium text-[#E11D48]">
                    Select at least 1 available seat from the hall map before continuing.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Bottom Confirm Bar for 2D Quick-Book */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sky-400/20 bg-[#060B19]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
            {zeroSeatPrompt && selectedSeatIds.length === 0 && (
              <p role="status" className="mb-2 text-[11px] font-medium text-[#E11D48]">
                Select at least 1 available seat from the hall map before continuing.
              </p>
            )}
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block truncate font-mono-tabular text-base font-semibold text-[#F4F4F5]">
                  {formatPkr(subtotalPkr)}
                </span>
                <span className="block truncate text-[11px] text-slate-400">
                  {selectedSeatIds.length > 0
                    ? `${selectedSeatIds.length} Seat${selectedSeatIds.length === 1 ? '' : 's'} · ${selectedSeatIds.join(', ')}`
                    : 'Tap seats above to select'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleAttemptConfirm}
                className={`min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedSeatIds.length === 0
                    ? 'border border-blue-400/25 bg-[#0D162C] text-slate-200 hover:border-[#38BDF8]'
                    : 'bg-[#2563EB] text-white shadow-lg shadow-blue-500/25 hover:bg-[#3B82F6]'
                }`}
              >
                Confirm Seats{selectedSeatIds.length > 0 ? ` (${selectedSeatIds.length})` : ''}
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
};
