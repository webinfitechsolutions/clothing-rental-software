import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { GarmentCategory, Booking } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatRelativeTime(isoStr: string): string {
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(isoStr);
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function daysBetween(startStr: string, endStr: string): number {
  const a = new Date(startStr).setHours(0, 0, 0, 0);
  const b = new Date(endStr).setHours(0, 0, 0, 0);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

const CATEGORY_PREFIX: Record<GarmentCategory, string> = {
  'Bridal Wear': 'BRL',
  'Groom Wear': 'GRW',
  Lehengas: 'LEH',
  Sarees: 'SAR',
  Sherwanis: 'SHR',
  'Indo Western': 'IND',
  'Party Wear': 'PTY',
  Gowns: 'GWN',
  'Kids Wear': 'KID',
  Accessories: 'ACC',
};

export function generateGarmentId(category: GarmentCategory, existingIds: string[]): string {
  const prefix = `GJ5-${CATEGORY_PREFIX[category]}`;
  let maxNum = 0;
  for (const id of existingIds) {
    if (id.startsWith(prefix + '-')) {
      const n = parseInt(id.split('-')[2] || '0', 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateQRToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = (len: number) => {
    const arr = new Uint8Array(len);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr, (b) => chars[b % chars.length]).join('');
  };
  return `GJ5QR-${rand(4)}-${rand(4)}-${rand(4)}`;
}

export function buildGarmentQRUrl(garmentId: string, token: string): string {
  if (typeof window === 'undefined') {
    return `https://gj5fashion.in/#/garments/${garmentId}?token=${token}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/garments/${encodeURIComponent(garmentId)}?token=${encodeURIComponent(token)}`;
}

export function parseQRPayload(raw: string): { garmentId?: string; token?: string } {
  const trimmed = raw.trim();
  // Check URL format: ...#/garments/GJ5-BRL-001?token=GJ5QR-...
  const urlMatch = trimmed.match(/#\/garments\/([^?&#]+)(?:\?token=([^&#]+))?/i);
  if (urlMatch) {
    return {
      garmentId: decodeURIComponent(urlMatch[1]),
      token: urlMatch[2] ? decodeURIComponent(urlMatch[2]) : undefined,
    };
  }
  // Check raw token format
  if (/^GJ5QR-/i.test(trimmed)) {
    return { token: trimmed.toUpperCase() };
  }
  // Check garment ID format
  if (/^GJ5-[A-Z]+-\d+/i.test(trimmed)) {
    return { garmentId: trimmed.toUpperCase() };
  }
  return { garmentId: trimmed, token: trimmed };
}

export function checkBookingOverlap(
  bookings: Booking[],
  garmentId: string,
  pickupDate: string,
  returnDate: string,
  excludeBookingId?: string
): Booking | null {
  const activeStatuses = new Set([
    'Confirmed',
    'Advance Paid',
    'Ready for Pickup',
    'Issued',
    'Overdue',
  ]);
  const start = new Date(pickupDate).setHours(0, 0, 0, 0);
  const end = new Date(returnDate).setHours(23, 59, 59, 999);

  for (const b of bookings) {
    if (b.garmentId !== garmentId) continue;
    if (excludeBookingId && b.id === excludeBookingId) continue;
    if (!activeStatuses.has(b.status)) continue;

    const bStart = new Date(b.pickupDate).setHours(0, 0, 0, 0);
    const bEnd = new Date(b.expectedReturnDate).setHours(23, 59, 59, 999);
    if (start <= bEnd && end >= bStart) {
      return b;
    }
  }
  return null;
}

export function getBookingBalance(b: Booking): number {
  const totalDue = b.rentalAmount - b.discount + b.lateFee + b.damageCharge;
  const totalPaid = b.advancePaid + b.balancePaid;
  return Math.max(0, totalDue - totalPaid);
}

export function exportToCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = String(r[h] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
