import { useEffect, useMemo, useState } from 'react';
import { CheckoutPage } from './components/CheckoutPage';
import { HomePage } from './components/HomePage';
import { MovieDetailsPage } from './components/MovieDetailsPage';
import { Navbar } from './components/Navbar';
import { MyBookingsDrawer, TrailerModal } from './components/Overlays';
import { SeatSelectionPage } from './components/SeatSelectionPage';
import { ETicketPage, ExitCompletePage } from './components/TicketAndExitPages';
import {
  CONCESSIONS,
  EMPORIUM_BRANCH,
  getSevenDaySchedule,
  MOVIES,
  SCREEN_SPECS,
} from './data/cinemaData';
import type {
  AppRoute,
  Booking,
  Movie,
  PaymentMethod,
  Seat,
  SeatViewMode,
  SelectedConcession,
  Showtime,
} from './types/cinema';
import {
  calculatePriceBreakdown,
  generateBookingReference,
  generateSeatsForShowtime,
  getDefaultFocusSeatId,
  sortSeatIds,
} from './utils/cinemaEngine';

const STORAGE_KEY = 'uc_emporium_bookings_v2';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');

  const [selectedMovieId, setSelectedMovieId] = useState<string>(MOVIES[0].id);
  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);
  const [activeShowtime, setActiveShowtime] = useState<Showtime | null>(null);

  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [activeSeatId, setActiveSeatId] = useState<string>('J10');
  const [seatViewMode, setSeatViewMode] = useState<SeatViewMode>('3d');

  const [concessions, setConcessions] = useState<SelectedConcession[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Booking[]) : [];
    } catch {
      return [];
    }
  });
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);

  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [bookingsDrawerOpen, setBookingsDrawerOpen] = useState(false);

  const scheduleDays = useMemo(() => getSevenDaySchedule(), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookings]);

  const selectedMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) ?? MOVIES[0],
    [selectedMovieId],
  );

  const activeDateLabel =
    scheduleDays.find((d) => d.index === selectedDateIndex)?.fullLabel ?? 'Today';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHome = (sectionId?: string) => {
    setRoute('home');
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      scrollToTop();
    }
  };

  const handleSelectMovie = (movieId: string) => {
    setSelectedMovieId(movieId);
    setRoute('details');
    scrollToTop();
  };

  const handleSelectShowtime = (showtime: Showtime) => {
    const spec = SCREEN_SPECS[showtime.screenId];
    const generatedSeats = generateSeatsForShowtime(showtime.screenId, showtime.id);
    const defaultFocus = getDefaultFocusSeatId(generatedSeats, spec);

    setActiveShowtime(showtime);
    setSeats(generatedSeats);
    setActiveSeatId(defaultFocus);
    setSelectedSeatIds([]);
    setSeatViewMode('3d');
    setConcessions([]);
    setRoute('seats');
    scrollToTop();
  };

  const handleToggleSeat = (seatId: string) => {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat || seat.occupied) return;

    setSelectedSeatIds((prev) =>
      sortSeatIds(
        prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId],
      ),
    );
  };

  const handleUpdateConcessionQty = (itemId: string, delta: number) => {
    const item = CONCESSIONS.find((c) => c.id === itemId);
    if (!item) return;

    setConcessions((prev) => {
      const existing = prev.find((entry) => entry.item.id === itemId);
      if (!existing) {
        if (delta <= 0) return prev;
        return [...prev, { item, quantity: delta }];
      }
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((entry) => entry.item.id !== itemId);
      }
      return prev.map((entry) =>
        entry.item.id === itemId ? { ...entry, quantity: nextQty } : entry,
      );
    });
  };

  const handleCompleteBooking = (customerName: string, customerEmail: string) => {
    if (!activeShowtime || selectedSeatIds.length === 0) return;

    const spec = SCREEN_SPECS[activeShowtime.screenId];
    const pricing = calculatePriceBreakdown(
      selectedSeatIds,
      spec,
      concessions,
      paymentMethod,
      seats,
    );
    const createdAtIso = new Date().toISOString();
    const reference = generateBookingReference(
      `${selectedMovie.id}-${activeShowtime.id}-${selectedSeatIds.join('-')}-${createdAtIso}`,
    );

    const newBooking: Booking = {
      id: `${reference}-${Date.now()}`,
      reference,
      branchName: EMPORIUM_BRANCH.name,
      movieId: selectedMovie.id,
      movieTitle: selectedMovie.title,
      moviePoster: selectedMovie.posterImage,
      movieTheme: selectedMovie.posterTheme,
      screenId: activeShowtime.screenId,
      screenTier: spec.tier,
      screenName: spec.name,
      screenNumber: spec.screenNumber,
      gateLabel: spec.gateLabel,
      dateLabel: activeDateLabel,
      showtime: activeShowtime.time,
      seatIds: sortSeatIds(selectedSeatIds),
      concessions: concessions
        .filter((c) => c.quantity > 0)
        .map((c) => ({
          name: c.item.name,
          quantity: c.quantity,
          pricePkr: c.item.pricePkr,
        })),
      paymentMethod,
      pricing,
      customerName,
      customerEmail,
      createdAtIso,
    };

    setBookings((prev) => [newBooking, ...prev]);
    setActiveBooking(newBooking);
    setRoute('ticket');
    scrollToTop();
  };

  const handleFinishAndExit = () => {
    setSelectedSeatIds([]);
    setConcessions([]);
    setActiveShowtime(null);
    setSeats([]);
    setRoute('exit');
    scrollToTop();
  };

  return (
    <div className="min-h-screen bg-[#060B19] text-[#F4F4F5]">
      <Navbar
        currentRoute={route}
        bookingsCount={bookings.length}
        onNavigateHome={handleNavigateHome}
        onOpenBookings={() => setBookingsDrawerOpen(true)}
      />

      {route === 'home' && (
        <HomePage
          onSelectMovie={handleSelectMovie}
          onOpenTrailer={setTrailerMovie}
        />
      )}

      {route === 'details' && (
        <MovieDetailsPage
          movie={selectedMovie}
          selectedDateIndex={selectedDateIndex}
          onSelectDateIndex={setSelectedDateIndex}
          onBackHome={() => handleNavigateHome('now-showing')}
          onOpenTrailer={setTrailerMovie}
          onSelectShowtime={handleSelectShowtime}
        />
      )}

      {route === 'seats' && activeShowtime && (
        <SeatSelectionPage
          movie={selectedMovie}
          showtime={activeShowtime}
          dateLabel={activeDateLabel}
          seats={seats}
          selectedSeatIds={selectedSeatIds}
          activeSeatId={activeSeatId}
          viewMode={seatViewMode}
          onChangeViewMode={setSeatViewMode}
          onToggleSeat={handleToggleSeat}
          onFocusSeat={setActiveSeatId}
          onBackToDetails={() => {
            setRoute('details');
            scrollToTop();
          }}
          onConfirmSeats={() => {
            if (selectedSeatIds.length === 0) return;
            setRoute('checkout');
            scrollToTop();
          }}
        />
      )}

      {route === 'checkout' && activeShowtime && selectedSeatIds.length > 0 && (
        <CheckoutPage
          movie={selectedMovie}
          showtime={activeShowtime}
          dateLabel={activeDateLabel}
          seats={seats}
          selectedSeatIds={selectedSeatIds}
          concessions={concessions}
          paymentMethod={paymentMethod}
          onUpdateConcessionQty={handleUpdateConcessionQty}
          onChangePaymentMethod={setPaymentMethod}
          onBackToSeats={() => {
            setRoute('seats');
            scrollToTop();
          }}
          onCompleteBooking={handleCompleteBooking}
        />
      )}

      {route === 'ticket' && activeBooking && (
        <ETicketPage
          booking={activeBooking}
          onFinishAndExit={handleFinishAndExit}
        />
      )}

      {route === 'exit' && activeBooking && (
        <ExitCompletePage
          booking={activeBooking}
          onReturnHome={() => handleNavigateHome()}
          onBookAnotherMovie={() => handleNavigateHome('now-showing')}
        />
      )}

      <TrailerModal
        movie={trailerMovie}
        onClose={() => setTrailerMovie(null)}
        onBookMovie={handleSelectMovie}
      />

      <MyBookingsDrawer
        open={bookingsDrawerOpen}
        bookings={bookings}
        onClose={() => setBookingsDrawerOpen(false)}
        onViewTicket={(bk) => {
          setActiveBooking(bk);
          setRoute('ticket');
          scrollToTop();
        }}
      />
    </div>
  );
}
