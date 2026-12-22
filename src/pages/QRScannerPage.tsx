import React, { useState } from 'react';
import {
  QrCode,
  CheckCircle2,
  Sparkles,
  CalendarPlus,
  Send,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConditionBadge,
  PageHeader,
  StatusBadge,
} from '@/components/ui/primitives';
import { QRScannerWidget } from '@/components/qr/QRScannerModal';
import type { Garment } from '@/types';
import { formatDate, formatINR, todayISO } from '@/lib/utils';

export const QRScannerPage: React.FC = () => {
  const {
    garments,
    bookings,
    customers,
    settings,
    openGarment,
    navigate,
    markGarmentStatus,
    createCleaningRecord,
  } = useStore();

  const [scanResult, setScanResult] = useState<{
    garment: Garment;
    status: 'valid' | 'disabled' | 'revoked';
    token?: string;
  } | null>(null);

  const activeGarment = scanResult
    ? garments.find((g) => g.id === scanResult.garment.id) || scanResult.garment
    : null;

  const activeBooking = activeGarment
    ? bookings.find(
        (b) =>
          b.garmentId === activeGarment.id &&
          ['Confirmed', 'Advance Paid', 'Ready for Pickup', 'Issued', 'Overdue'].includes(b.status)
      )
    : undefined;

  const history = activeGarment
    ? bookings.filter((b) => b.garmentId === activeGarment.id).slice(0, 4)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Instant Showroom Tracking"
        title="QR Code Scanner"
        description={`Scan any ${settings.businessName} physical hang-tag with your camera or enter a Garment ID to view availability, history, issue, return, or route to cleaning.`}
        actions={
          <Button variant="outline" onClick={() => navigate('qr-tags')}>
            <QrCode className="h-4 w-4 text-[#A6824E]" /> Manage & Print Tags
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Camera & Manual Lookup */}
        <div className="lg:col-span-6 space-y-5">
          <Card className="p-5">
            <QRScannerWidget
              onResolved={(garment, status, token) => {
                setScanResult({ garment, status, token });
              }}
            />
          </Card>

          {/* Test Revoked Tag Feature (great for demo!) */}
          <Card className="p-4 bg-[#FBF9F5] border-dashed border-[#D5CCB9]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B5E] mb-1">
              Demo Security Test
            </p>
            <p className="text-xs text-[#5A5A60]">
              Try scanning a revoked old token from <strong className="font-mono">CRS-GWN-001</strong> to see how lost/damaged tags are rejected automatically:
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2.5"
              onClick={() => {
                const g = garments.find((x) => x.id === 'CRS-GWN-001');
                if (g) setScanResult({ garment: g, status: 'revoked', token: 'CRSQR-GD01-OLD1-000X' });
              }}
            >
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Simulate Revoked Tag Scan
            </Button>
          </Card>
        </div>

        {/* Right: Scanned Garment Result Panel */}
        <div className="lg:col-span-6">
          {!activeGarment ? (
            <Card className="h-full min-h-[420px] flex flex-col items-center justify-center text-center p-8 bg-[#FBF9F5] border-dashed border-[#D5CCB9]">
              <div className="h-16 w-16 rounded-2xl bg-[#18243A] flex items-center justify-center text-[#C6A16B] mb-4 shadow">
                <QrCode className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#18243A]">
                Awaiting QR Scan
              </h3>
              <p className="text-sm text-[#6B675E] max-w-sm mt-1.5">
                Scan a hang-tag on the left or tap any quick demo tag to instantly open the garment record and staff workflow actions here.
              </p>
            </Card>
          ) : (
            <Card className="overflow-hidden border-[#C6A16B]/60 shadow-md">
              {/* Verification Header */}
              <div
                className={`px-5 py-3 flex items-center justify-between text-xs font-semibold ${
                  scanResult?.status === 'valid'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-rose-700 text-white'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {scanResult?.status === 'valid' ? (
                    <>
                      <ShieldCheck className="h-4 w-4" /> Authentic QR Tag Verified
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4" /> Tag {scanResult?.status?.toUpperCase()} — Do Not Use
                    </>
                  )}
                </span>
                <span className="font-mono">{scanResult?.token || activeGarment.qrToken}</span>
              </div>

              <div className="p-5 space-y-5">
                {/* Summary Header */}
                <div className="flex gap-4">
                  <img
                    src={activeGarment.photos[0]}
                    alt={activeGarment.name}
                    className="h-32 w-24 rounded-xl object-cover object-top border border-[#E5DEC9] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#A6824E]">
                        {activeGarment.id}
                      </span>
                      <StatusBadge status={activeGarment.status} />
                      <ConditionBadge condition={activeGarment.condition} />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#18243A] mt-1">
                      {activeGarment.name}
                    </h3>
                    <p className="text-xs text-[#6B675E] mt-0.5">
                      {activeGarment.category} · Size {activeGarment.size} · {activeGarment.color}
                    </p>
                    <div className="mt-2.5 flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-[#8E8A80]">Rent: </span>
                        <strong className="text-[#18243A]">{formatINR(activeGarment.rentalPrice)}</strong>
                      </div>
                      <div>
                        <span className="text-[#8E8A80]">Deposit: </span>
                        <strong className="text-[#18243A]">{formatINR(activeGarment.securityDeposit)}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Active Booking */}
                {activeBooking && (
                  <div className="rounded-xl bg-[#FBF9F5] border border-[#EAE2D3] p-3.5 text-xs flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#18243A]">
                        Active Booking: {activeBooking.id}
                      </p>
                      <p className="text-[#6B675E] mt-0.5">
                        {customers.find((c) => c.id === activeBooking.customerId)?.name} · Due{' '}
                        {formatDate(activeBooking.expectedReturnDate)}
                      </p>
                    </div>
                    <StatusBadge status={activeBooking.status} />
                  </div>
                )}

                {/* Instant Staff Actions */}
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C7B5E]">
                    Instant QR Actions
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => navigate('bookings', { bookingPrefillGarmentId: activeGarment.id })}
                    >
                      <CalendarPlus className="h-4 w-4" /> Create Booking
                    </Button>
                    <Button size="sm" onClick={() => navigate('returns')}>
                      <Send className="h-4 w-4" /> Issue Garment
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => navigate('returns')}>
                      <RotateCcw className="h-4 w-4" /> Process Return
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        createCleaningRecord({
                          garmentId: activeGarment.id,
                          cleaningDate: todayISO(),
                          status: 'Waiting for Cleaning',
                          cost: 500,
                          staffMember: settings.currentUserName,
                          vendorOrType: 'Premium Dry Cleaner',
                          notes: 'Queued via QR Scanner.',
                        })
                      }
                    >
                      <Sparkles className="h-4 w-4 text-amber-600" /> Send to Cleaning
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => markGarmentStatus(activeGarment.id, 'Available')}
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Mark Available
                    </Button>
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => openGarment(activeGarment.id, scanResult?.token)}
                    >
                      <ExternalLink className="h-4 w-4" /> Full Details
                    </Button>
                  </div>
                </div>

                {/* Rental History Snippet */}
                {history.length > 0 && (
                  <CardHeader className="p-0 pt-2">
                    <div className="w-full">
                      <CardTitle className="text-xs uppercase tracking-wider text-[#8C7B5E] mb-2">
                        Recent Rental History
                      </CardTitle>
                      <CardContent className="p-0 space-y-1.5">
                        {history.map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-[#FBF9F5]"
                          >
                            <span className="text-[#18243A] font-medium">
                              {customers.find((c) => c.id === h.customerId)?.name} ({formatDate(h.eventDate)})
                            </span>
                            <StatusBadge status={h.status} />
                          </div>
                        ))}
                      </CardContent>
                    </div>
                  </CardHeader>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
