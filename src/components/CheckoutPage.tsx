import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { CONCESSIONS, EMPORIUM_BRANCH, SCREEN_SPECS } from '../data/cinemaData';
import type { Movie, PaymentMethod, Seat, SelectedConcession, Showtime } from '../types/cinema';
import { calculatePriceBreakdown, formatPkr, getSeatZoneInfo } from '../utils/cinemaEngine';
import { PosterVisual } from './PosterVisual';

interface CheckoutPageProps {
  movie: Movie;
  showtime: Showtime;
  dateLabel: string;
  seats: Seat[];
  selectedSeatIds: string[];
  concessions: SelectedConcession[];
  paymentMethod: PaymentMethod;
  onUpdateConcessionQty: (itemId: string, delta: number) => void;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  onBackToSeats: () => void;
  onCompleteBooking: (customerName: string, customerEmail: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  movie,
  showtime,
  dateLabel,
  seats,
  selectedSeatIds,
  concessions,
  paymentMethod,
  onUpdateConcessionQty,
  onChangePaymentMethod,
  onBackToSeats,
  onCompleteBooking,
}) => {
  const spec = SCREEN_SPECS[showtime.screenId];

  const [concessionsOpen, setConcessionsOpen] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [walletPhone, setWalletPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const pricing = useMemo(
    () => calculatePriceBreakdown(selectedSeatIds, spec, concessions, paymentMethod, seats),
    [selectedSeatIds, spec, concessions, paymentMethod, seats],
  );

  // Group selected seats by pricing zone for transparent Order Summary display
  const ticketZoneLines = useMemo(() => {
    const map = new Map<string, { label: string; unitPkr: number; count: number; totalPkr: number }>();
    selectedSeatIds.forEach((id) => {
      const matched = seats.find((s) => s.id === id);
      const rowLetter = id.replace(/\d+/g, '');
      const seatNum = parseInt(id.replace(/\D+/g, ''), 10) || 1;
      const info = matched
        ? { label: matched.zoneLabel, unitPkr: matched.pricePkr }
        : (() => {
            const z = getSeatZoneInfo(rowLetter, seatNum, spec);
            return { label: z.zoneLabel, unitPkr: z.pricePkr };
          })();
      const key = `${info.label}-${info.unitPkr}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.totalPkr += info.unitPkr;
      } else {
        map.set(key, {
          label: info.label,
          unitPkr: info.unitPkr,
          count: 1,
          totalPkr: info.unitPkr,
        });
      }
    });
    return Array.from(map.values());
  }, [selectedSeatIds, seats, spec]);

  const getQty = (id: string) =>
    concessions.find((c) => c.item.id === id)?.quantity ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customerName.trim()) {
      setFormError('Please enter the ticket holder full name.');
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      setFormError('Please enter a valid email address for your e-ticket.');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12 || !cardExpiry.trim()) {
        setFormError('Please enter your card number and expiry date.');
        return;
      }
    }
    if (paymentMethod === 'mobile-wallet') {
      const phoneDigits = walletPhone.replace(/\D/g, '');
      if (phoneDigits.length < 10) {
        setFormError('Please enter a valid Pakistani mobile wallet number (e.g. 0300 1234567).');
        return;
      }
    }

    onCompleteBooking(customerName.trim(), customerEmail.trim());
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-12">
      <button
        type="button"
        onClick={onBackToSeats}
        className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-[#38BDF8] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Modify Seats</span>
      </button>

      <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:mt-4 sm:text-4xl">
        Checkout & Payment Summary
      </h1>
      <p className="mt-1 text-sm text-slate-400">
        {EMPORIUM_BRANCH.name} · Review your seats, optional cinema concessions, and payment method.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          {/* Movie & Seats Summary Card */}
          <section className="flex flex-row gap-3.5 rounded-xl border border-blue-400/15 bg-[#0D162C] p-4 sm:gap-5 sm:p-5">
            <div className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-blue-400/15 sm:w-28">
              <PosterVisual movie={movie} className="h-full w-full" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p
                  className={`text-xs font-medium ${
                    spec.tier === 'platinum-vip' ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                  }`}
                >
                  {spec.screenNumber} — {spec.name}
                </p>
                {spec.hasInSeatDining && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E2E8F0]">
                    <UtensilsCrossed className="h-3 w-3 shrink-0 text-[#38BDF8]" />
                    In-Seat Dining Service
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#F4F4F5] sm:text-2xl">
                {movie.title}
              </h2>
              <p className="mt-1.5 text-xs text-slate-400">
                {dateLabel} · {showtime.time} · {showtime.formatLabel}
              </p>
              <div className="mt-3 border-t border-blue-400/15 pt-2.5 sm:mt-4 sm:pt-3">
                <p className="text-xs text-slate-400">
                  Selected Seats ({selectedSeatIds.length}):{' '}
                  <span className="font-mono-tabular font-semibold text-[#F4F4F5] break-words">
                    {selectedSeatIds.join(', ')}
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* Collapsible Concessions Add-On */}
          <section className="rounded-xl border border-blue-400/15 bg-[#0D162C]">
            <button
              type="button"
              onClick={() => setConcessionsOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left cursor-pointer sm:p-5"
            >
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#F4F4F5] sm:text-xl">
                  Concessions Add-On
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {spec.hasInSeatDining
                    ? 'Delivered directly to your Platinum recliner side table before trailers'
                    : 'Optional · Prepared fresh for express pickup at Level 2 Express Counter'}
                </p>
              </div>
              {concessionsOpen ? (
                <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
              ) : (
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
              )}
            </button>

            {concessionsOpen && (
              <div className="divide-y divide-blue-400/15 border-t border-blue-400/15 px-4 sm:px-5">
                {CONCESSIONS.map((item) => {
                  const qty = getQty(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3.5 sm:gap-4 sm:py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#F4F4F5]">{item.name}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{item.description}</p>
                        <p className="mt-1 font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                          {formatPkr(item.pricePkr)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          disabled={qty === 0}
                          onClick={() => onUpdateConcessionQty(item.id, -1)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-400/20 bg-[#060B19] text-slate-300 transition-colors hover:border-[#3B82F6] disabled:opacity-35 cursor-pointer sm:h-8 sm:w-8"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono-tabular text-sm font-semibold text-[#F4F4F5]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add ${item.name}`}
                          onClick={() => onUpdateConcessionQty(item.id, 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-400/20 bg-[#060B19] text-slate-300 transition-colors hover:border-[#3B82F6] hover:text-[#38BDF8] cursor-pointer sm:h-8 sm:w-8"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Guest Details & Payment Method */}
          <section className="rounded-xl border border-blue-400/15 bg-[#0D162C] p-4 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-[#F4F4F5] sm:text-xl">
              Guest Details & Payment
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="guest-name" className="block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="guest-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Hamza Tariq"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-blue-400/20 bg-[#060B19] px-3.5 py-2.5 text-base text-[#F4F4F5] placeholder:text-slate-600 focus:border-[#3B82F6] focus:outline-none sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="guest-email" className="block text-xs font-medium text-slate-300">
                  Email for Digital E-Ticket
                </label>
                <input
                  id="guest-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-blue-400/20 bg-[#060B19] px-3.5 py-2.5 text-base text-[#F4F4F5] placeholder:text-slate-600 focus:border-[#3B82F6] focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-medium text-slate-300">Payment Method</p>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { id: 'card' as const, label: 'Credit / Debit Card', icon: CreditCard },
                  {
                    id: 'mobile-wallet' as const,
                    label: 'JazzCash / EasyPaisa / Raast',
                    icon: Smartphone,
                  },
                  {
                    id: 'box-office' as const,
                    label: 'Reserve & Pay at Box Office',
                    icon: Store,
                  },
                ].map(({ id, label, icon: Icon }) => {
                  const active = paymentMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangePaymentMethod(id)}
                      className={`flex min-h-[44px] items-center gap-2.5 rounded-lg border p-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3B82F6] bg-[#2563EB]/20 text-[#F4F4F5] shadow-sm shadow-blue-500/20'
                          : 'border-blue-400/15 bg-[#060B19] text-slate-400 hover:border-blue-400/35 hover:text-slate-200'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-slate-500'}`} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {paymentMethod === 'card' && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="card-number" className="block text-xs font-medium text-slate-300">
                    Card Number
                  </label>
                  <input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-blue-400/20 bg-[#060B19] px-3.5 py-2.5 font-mono-tabular text-base text-[#F4F4F5] placeholder:text-slate-600 focus:border-[#3B82F6] focus:outline-none sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="card-expiry" className="block text-xs font-medium text-slate-300">
                    Expiry (MM/YY)
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="08/29"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-blue-400/20 bg-[#060B19] px-3.5 py-2.5 font-mono-tabular text-base text-[#F4F4F5] placeholder:text-slate-600 focus:border-[#3B82F6] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'mobile-wallet' && (
              <div className="mt-4">
                <label htmlFor="wallet-phone" className="block text-xs font-medium text-slate-300">
                  Mobile Account / Raast ID Number
                </label>
                <input
                  id="wallet-phone"
                  type="tel"
                  value={walletPhone}
                  onChange={(e) => setWalletPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="mt-1.5 min-h-[44px] w-full max-w-sm rounded-lg border border-blue-400/20 bg-[#060B19] px-3.5 py-2.5 font-mono-tabular text-base text-[#F4F4F5] placeholder:text-slate-600 focus:border-[#3B82F6] focus:outline-none sm:text-sm"
                />
              </div>
            )}

            {paymentMethod === 'box-office' && (
              <p className="mt-4 text-xs text-slate-400">
                Your seats are held until 20 minutes prior to showtime. Settle in cash or card at
                Universal Cinemas Box Office, Emporium Mall Level 2. Online booking fee is waived.
              </p>
            )}

            {formError && (
              <p role="alert" className="mt-4 text-xs font-medium text-[#E11D48]">
                {formError}
              </p>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: ITEMIZED PKR PRICE BREAKDOWN */}
        <aside className="min-w-0 lg:col-span-5">
          <div className="rounded-xl border border-blue-400/15 bg-[#0D162C] p-4 sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-semibold text-[#F4F4F5] sm:text-2xl">
              Order Summary
            </h2>

            <dl className="mt-5 space-y-3 text-sm sm:mt-6 sm:space-y-3.5">
              {ticketZoneLines.map((line) => (
                <div
                  key={`${line.label}-${line.unitPkr}`}
                  className="flex items-start justify-between gap-3 text-slate-300"
                >
                  <dt className="min-w-0">
                    {line.label} ({line.count} × {formatPkr(line.unitPkr)})
                  </dt>
                  <dd className="shrink-0 font-mono-tabular font-medium text-[#F4F4F5]">
                    {formatPkr(line.totalPkr)}
                  </dd>
                </div>
              ))}

              <div className="flex items-start justify-between gap-3 text-slate-300">
                <dt className="min-w-0">
                  Booking & Convenience Fee
                  {paymentMethod === 'box-office' ? ' (Waived)' : ''}
                </dt>
                <dd className="shrink-0 font-mono-tabular font-medium text-[#F4F4F5]">
                  {formatPkr(pricing.bookingFee)}
                </dd>
              </div>

              {concessions.filter((c) => c.quantity > 0).length > 0 && (
                <div className="border-t border-blue-400/15 pt-3 space-y-2">
                  {concessions
                    .filter((c) => c.quantity > 0)
                    .map(({ item, quantity }) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 text-xs text-slate-400"
                      >
                        <dt className="min-w-0">
                          {quantity}× {item.name}
                        </dt>
                        <dd className="shrink-0 font-mono-tabular text-slate-200">
                          {formatPkr(item.pricePkr * quantity)}
                        </dd>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-blue-400/15 pt-4 text-base font-semibold">
                <dt className="min-w-0 text-[#F4F4F5]">Total Payable</dt>
                <dd className="shrink-0 font-mono-tabular text-xl text-[#38BDF8]">
                  {formatPkr(pricing.totalPkr)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              className="mt-6 min-h-[48px] w-full rounded-lg bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 cinema-ease hover:bg-[#3B82F6] active:scale-[0.99] cursor-pointer"
            >
              Complete Booking
            </button>

            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#38BDF8]" />
              <span>Instant digital QR e-ticket confirmation</span>
            </p>
          </div>
        </aside>
      </form>
    </main>
  );
};
