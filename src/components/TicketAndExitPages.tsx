import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Home, LogOut, Ticket } from 'lucide-react';
import type { Booking } from '../types/cinema';
import { formatPkr } from '../utils/cinemaEngine';

interface ETicketPageProps {
  booking: Booking;
  onFinishAndExit: () => void;
}

function buildQrModules(reference: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < reference.length; i++) {
    hash ^= reference.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (!inFinder) {
        hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
        grid[r][c] = (Math.abs(hash) % 10) < 5;
      }
    }
  }
  return grid;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderHighResTicketCanvas(
  booking: Booking,
  qrModules: boolean[][],
): HTMLCanvasElement {
  const width = 1600;
  const height = 760;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const isVipPass = /platinum|vip|gold/i.test(booking.screenName);

  ctx.fillStyle = '#060B19';
  ctx.fillRect(0, 0, width, height);

  const pad = 40;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  const stubX = 1110;

  drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
  const bgGrad = ctx.createLinearGradient(pad, pad, width - pad, height - pad);
  bgGrad.addColorStop(0, '#0D162C');
  bgGrad.addColorStop(1, '#081022');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = isVipPass ? 'rgba(226, 232, 240, 0.5)' : 'rgba(56, 189, 248, 0.5)';
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, pad + 2, pad + 2, cardW - 4, cardH - 4, 26);
  ctx.clip();
  ctx.fillStyle = '#080F21';
  ctx.fillRect(stubX, pad, width - pad - stubX, cardH);

  const brandRibbon = ctx.createLinearGradient(pad, pad, stubX, pad);
  brandRibbon.addColorStop(0, '#2563EB');
  brandRibbon.addColorStop(0.65, '#38BDF8');
  brandRibbon.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
  ctx.fillStyle = brandRibbon;
  ctx.fillRect(pad, pad, cardW, 8);
  ctx.restore();

  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stubX, pad + 24);
  ctx.lineTo(stubX, height - pad - 24);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#060B19';
  ctx.beginPath();
  ctx.arc(stubX, pad, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(stubX, height - pad, 18, 0, Math.PI * 2);
  ctx.fill();

  const leftX = 96;
  ctx.fillStyle = isVipPass ? '#E2E8F0' : '#38BDF8';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('UNIVERSAL CINEMAS', leftX, 118);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(booking.branchName.toUpperCase(), leftX, 148);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`REF · ${booking.reference}`, stubX - 48, 122);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, 174);
  ctx.lineTo(stubX - 48, 174);
  ctx.stroke();

  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 50px Georgia, serif';
  ctx.fillText(booking.movieTitle, leftX, 246);

  ctx.fillStyle = isVipPass ? '#E2E8F0' : '#38BDF8';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${booking.screenNumber} — ${booking.screenName}`, leftX, 288);

  const metaY = 362;
  const drawMeta = (label: string, value: string, x: number, highlight = false) => {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(label, x, metaY);
    ctx.fillStyle = highlight ? '#38BDF8' : '#F4F4F5';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(value, x, metaY + 34);
  };

  drawMeta('DATE', booking.dateLabel, leftX);
  drawMeta('SHOWTIME', booking.showtime, leftX + 275, true);
  drawMeta('ENTRY GATE', booking.gateLabel, leftX + 520);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('RESERVED SEATS', leftX, 466);

  let chipX = leftX;
  const chipY = 486;
  booking.seatIds.slice(0, 8).forEach((seatId) => {
    ctx.font = '700 24px "JetBrains Mono", monospace';
    const textW = ctx.measureText(seatId).width;
    const chipW = textW + 34;
    drawRoundedRect(ctx, chipX, chipY, chipW, 48, 10);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.fillText(seatId, chipX + 17, chipY + 32);
    chipX += chipW + 14;
  });

  if (booking.concessions.length > 0) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    const concText = `Concessions: ${booking.concessions
      .map((c) => `${c.quantity}x ${c.name}`)
      .join(' · ')}`;
    ctx.fillText(concText.slice(0, 84), leftX, 580);
  }

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.18)';
  ctx.beginPath();
  ctx.moveTo(leftX, 616);
  ctx.lineTo(stubX - 48, 616);
  ctx.stroke();

  const statusText = booking.customerName
    ? `${booking.customerName}  ·  ${
        booking.paymentMethod === 'box-office' ? 'Pay at Box Office' : 'Paid in Full'
      }`
    : booking.paymentMethod === 'box-office'
      ? 'Pay at Box Office (Hold Active)'
      : 'Paid in Full';

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(statusText, leftX, 666);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(formatPkr(booking.pricing.totalPkr), stubX - 48, 668);
  ctx.textAlign = 'left';

  const stubCenterX = stubX + (width - pad - stubX) / 2;
  const qrSize = 270;
  const qrBoxPad = 24;
  const qrBoxX = stubCenterX - (qrSize + qrBoxPad * 2) / 2;
  const qrBoxY = 175;

  drawRoundedRect(
    ctx,
    qrBoxX,
    qrBoxY,
    qrSize + qrBoxPad * 2,
    qrSize + qrBoxPad * 2,
    20,
  );
  ctx.fillStyle = '#F4F4F5';
  ctx.fill();

  const modSize = qrSize / qrModules.length;
  ctx.fillStyle = '#060B19';
  qrModules.forEach((row, rIdx) => {
    row.forEach((filled, cIdx) => {
      if (filled) {
        ctx.fillRect(
          qrBoxX + qrBoxPad + cIdx * modSize,
          qrBoxY + qrBoxPad + rIdx * modSize,
          Math.ceil(modSize),
          Math.ceil(modSize),
        );
      }
    });
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(booking.reference, stubCenterX, 550);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SCAN AT TURNSTILE', stubCenterX, 588);

  ctx.fillStyle = '#64748B';
  ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Arrive 15 mins prior to showtime', stubCenterX, 666);
  ctx.textAlign = 'left';

  return canvas;
}

export const ETicketPage: React.FC<ETicketPageProps> = ({ booking, onFinishAndExit }) => {
  const [downloaded, setDownloaded] = useState(false);
  const qrModules = useMemo(() => buildQrModules(booking.reference), [booking.reference]);
  const isVipPass = /platinum|vip|gold/i.test(booking.screenName);

  const handleDownloadTicket = () => {
    const canvas = renderHighResTicketCanvas(booking, qrModules);
    const filename = `${booking.reference}-ticket.png`;

    const triggerDownload = (href: string, revokeAfter: boolean) => {
      const link = document.createElement('a');
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (revokeAfter) {
        window.setTimeout(() => URL.revokeObjectURL(href), 1500);
      }
      setDownloaded(true);
    };

    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          triggerDownload(URL.createObjectURL(blob), true);
        } else {
          triggerDownload(canvas.toDataURL('image/png'), false);
        }
      }, 'image/png');
    } else {
      triggerDownload(canvas.toDataURL('image/png'), false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
      <div className="text-center">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-widest text-[#38BDF8] sm:text-xs">
          <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          BOOKING CONFIRMED
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F4F5] sm:mt-2 sm:text-4xl">
          Your Digital Boarding Pass
        </h1>
        <p className="mt-1 text-xs text-slate-400 sm:mt-2 sm:text-sm">
          Present this QR pass at {booking.gateLabel} for direct auditorium entry.
        </p>
      </div>

      {/* LUXURY BOARDING-PASS STYLE TICKET */}
      <article
        className={`mt-4 overflow-hidden rounded-2xl border bg-[#0D162C] sm:mt-8 ${
          isVipPass ? 'border-[#E2E8F0]/45' : 'border-sky-400/35'
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Ticket Body */}
          <div className="min-w-0 p-3.5 sm:p-8 md:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-400/15 pb-2.5 sm:pb-4">
              <span
                className={`font-display text-base font-semibold sm:text-lg ${
                  isVipPass ? 'text-[#E2E8F0]' : 'text-[#38BDF8]'
                }`}
              >
                Universal Cinemas
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-slate-300 sm:text-xs">
                REF · {booking.reference}
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-semibold text-[#F4F4F5] break-words sm:mt-5 sm:text-3xl">
              {booking.movieTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 sm:mt-1 sm:text-sm">
              {booking.branchName} · {booking.screenNumber} —{' '}
              <span className={isVipPass ? 'text-[#E2E8F0]' : 'text-slate-300'}>
                {booking.screenName}
              </span>
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-4">
              <div className="min-w-0">
                <dt className="text-[10px] font-medium text-slate-400 sm:text-[11px]">DATE</dt>
                <dd className="mt-0.5 text-xs font-semibold text-[#F4F4F5] sm:mt-1 sm:text-sm">
                  {booking.dateLabel}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-medium text-slate-400 sm:text-[11px]">SHOWTIME</dt>
                <dd className="mt-0.5 font-mono-tabular text-xs font-semibold text-[#38BDF8] sm:mt-1 sm:text-sm">
                  {booking.showtime}
                </dd>
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <dt className="text-[10px] font-medium text-slate-400 sm:text-[11px]">ENTRY GATE</dt>
                <dd className="mt-0.5 text-xs font-semibold text-[#F4F4F5] sm:mt-1 sm:text-sm">
                  {booking.gateLabel}
                </dd>
              </div>
            </dl>

            <div className="mt-3 border-t border-blue-400/15 pt-2.5 sm:mt-6 sm:pt-4">
              <p className="text-[10px] font-medium text-slate-400 sm:text-[11px]">RESERVED SEATS</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2 sm:gap-2">
                {booking.seatIds.map((seatId) => (
                  <span
                    key={seatId}
                    className="rounded-md border border-sky-400/45 bg-[#2563EB]/20 px-2.5 py-0.5 font-mono-tabular text-xs font-semibold text-[#38BDF8] sm:px-3 sm:py-1 sm:text-sm"
                  >
                    {seatId}
                  </span>
                ))}
              </div>
            </div>

            {booking.concessions.length > 0 && (
              <div className="mt-2.5 text-xs text-slate-400 sm:mt-4">
                Concessions:{' '}
                {booking.concessions.map((c) => `${c.quantity}× ${c.name}`).join(' · ')}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-blue-400/15 pt-2.5 text-xs text-slate-400 sm:mt-6 sm:pt-4">
              <span className="min-w-0 truncate">
                {booking.customerName ? `${booking.customerName} · ` : ''}
                {booking.paymentMethod === 'box-office'
                  ? 'Pay at Box Office (Hold Active)'
                  : 'Paid in Full'}
              </span>
              <span className="shrink-0 font-mono-tabular text-sm font-semibold text-[#F4F4F5]">
                {formatPkr(booking.pricing.totalPkr)}
              </span>
            </div>
          </div>

          {/* Right Perforated QR Stub */}
          <div className="flex flex-col items-center justify-center border-t border-dashed border-blue-400/20 bg-[#080F21] p-3.5 sm:p-8 md:col-span-4 md:border-l md:border-t-0">
            <div className="rounded-xl bg-[#F4F4F5] p-2 sm:p-3">
              <svg
                viewBox="0 0 21 21"
                className="h-28 w-28 sm:h-36 sm:w-36"
                role="img"
                aria-label={`QR Code for booking ${booking.reference}`}
              >
                <rect width="21" height="21" fill="#F4F4F5" />
                {qrModules.map((row, rIdx) =>
                  row.map((filled, cIdx) =>
                    filled ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx}
                        y={rIdx}
                        width="1"
                        height="1"
                        fill="#060B19"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>
            <p className="mt-2 font-mono-tabular text-xs font-semibold tracking-wider text-[#F4F4F5] sm:mt-3">
              {booking.reference}
            </p>
            <p className="mt-0.5 text-center text-[11px] text-slate-400 sm:mt-1">
              Scan at auditorium turnstile
            </p>
          </div>
        </div>
      </article>

      {/* ACTIONS */}
      <div className="mt-4 flex flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
        <button
          type="button"
          onClick={handleDownloadTicket}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-[#3B82F6] sm:min-h-[48px] sm:w-auto sm:py-3.5 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>{downloaded ? 'E-Ticket Downloaded' : 'Download E-Ticket'}</span>
        </button>

        <button
          type="button"
          onClick={onFinishAndExit}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-lg border border-blue-400/25 bg-[#0D162C] px-6 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] sm:min-h-[48px] sm:w-auto sm:py-3.5 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Finish & Exit Booking</span>
        </button>
      </div>

      {downloaded && (
        <p role="status" className="mt-4 text-center text-xs font-medium text-[#38BDF8]">
          High-resolution ticket pass ({booking.reference}-ticket.png) has been saved to your device.
        </p>
      )}
    </main>
  );
};

interface ExitCompletePageProps {
  booking: Booking;
  onReturnHome: () => void;
  onBookAnotherMovie: () => void;
}

export const ExitCompletePage: React.FC<ExitCompletePageProps> = ({
  booking,
  onReturnHome,
  onBookAnotherMovie,
}) => {
  return (
    <main className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-center justify-center px-4 py-10 text-center sm:px-6 sm:py-16">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sky-400/40 bg-[#2563EB]/15 text-[#38BDF8]">
        <Ticket className="h-6 w-6" />
      </div>

      <h1 className="mt-5 font-display text-2xl font-semibold text-[#F4F4F5] sm:mt-6 sm:text-4xl">
        Thank You for Booking with Universal Cinemas
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Your booking session is complete, your cart has been cleared, and your pass remains saved in{' '}
        <strong className="text-[#F4F4F5]">My Bookings</strong>. Please arrive{' '}
        <strong className="text-[#38BDF8]">15 minutes before showtime</strong> for smooth turnstile
        admission.
      </p>

      <div className="mt-6 w-full rounded-xl border border-blue-400/15 bg-[#0D162C] p-4 text-left sm:mt-8 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-400/15 pb-3">
          <span className="text-xs text-slate-400">Booking Reference</span>
          <span className="font-mono-tabular text-sm font-semibold text-[#38BDF8]">
            {booking.reference}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-400">Feature Film</dt>
            <dd className="mt-0.5 font-medium text-[#F4F4F5]">{booking.movieTitle}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Auditorium & Gate</dt>
            <dd className="mt-0.5 font-medium text-[#F4F4F5]">
              {booking.screenNumber} · {booking.gateLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Showtime</dt>
            <dd className="mt-0.5 font-mono-tabular font-medium text-[#F4F4F5]">
              {booking.dateLabel} · {booking.showtime}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Seats</dt>
            <dd className="mt-0.5 font-mono-tabular font-medium text-[#38BDF8]">
              {booking.seatIds.join(', ')}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={onReturnHome}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-[#3B82F6] sm:w-auto cursor-pointer"
        >
          <Home className="h-4 w-4" />
          <span>Return to Home Page</span>
        </button>

        <button
          type="button"
          onClick={onBookAnotherMovie}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-blue-400/20 bg-[#0D162C] px-6 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8] sm:w-auto cursor-pointer"
        >
          <span>Book Another Movie</span>
        </button>
      </div>
    </main>
  );
};
