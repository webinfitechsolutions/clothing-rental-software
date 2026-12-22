import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wrench,
  RotateCcw,
  Send,
  MapPin,
  Tag,
  History,
  Lock,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConditionBadge,
  Modal,
  StatusBadge,
  ConfirmDialog,
  EmptyState,
} from '@/components/ui/primitives';
import { QRHangTag } from '@/components/qr/QRHangTag';
import { formatDate, formatINR, todayISO } from '@/lib/utils';

export const GarmentDetailPage: React.FC = () => {
  const {
    nav,
    garments,
    bookings,
    customers,
    cleaningRecords,
    settings,
    navigate,
    markGarmentStatus,
    recordQRPrint,
    regenerateQRToken,
    createCleaningRecord,
  } = useStore();

  const garment = garments.find((g) => g.id === nav.garmentId);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [printOpen, setPrintOpen] = useState(false);
  const [regenOpen, setRegenOpen] = useState(false);

  if (!garment) {
    return (
      <EmptyState
        title="Garment Not Found"
        description={`No garment with ID "${nav.garmentId}" was found in the catalog.`}
        action={<Button onClick={() => navigate('inventory')}>Back to Inventory</Button>}
      />
    );
  }

  const isAdmin = settings.currentRole === 'Owner' || settings.currentRole === 'Manager';
  const garmentBookings = bookings
    .filter((b) => b.garmentId === garment.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const upcomingBooking = garmentBookings.find((b) =>
    ['Confirmed', 'Advance Paid', 'Ready for Pickup', 'Issued', 'Overdue'].includes(b.status)
  );
  const garmentCleaning = cleaningRecords.filter((c) => c.garmentId === garment.id);

  // Check if scanned QR token is revoked or disabled
  const scannedToken = nav.scannedToken;
  const isRevokedScan =
    scannedToken &&
    scannedToken.toUpperCase() !== garment.qrToken.toUpperCase() &&
    garment.qrDisabledHistory.some((h) => h.token.toUpperCase() === scannedToken.toUpperCase());

  const handlePrintTag = () => {
    recordQRPrint([garment.id]);
    window.print();
  };

  const handleSendToCleaning = () => {
    createCleaningRecord({
      garmentId: garment.id,
      cleaningDate: todayISO(),
      status: 'Waiting for Cleaning',
      cost: 500,
      staffMember: settings.currentUserName,
      vendorOrType: 'Premium Dry Cleaner',
      notes: 'Sent directly from garment detail screen.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 no-print">
        <button
          onClick={() => navigate('inventory')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6B675E] hover:text-[#18243A] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Inventory
        </button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
            <Printer className="h-4 w-4" /> Print QR Tag
          </Button>
          <Button
            variant="gold"
            size="sm"
            onClick={() => navigate('bookings', { bookingPrefillGarmentId: garment.id })}
          >
            <CalendarPlus className="h-4 w-4" /> Create Booking
          </Button>
        </div>
      </div>

      {/* Security Alert if scanned with revoked token */}
      {isRevokedScan && (
        <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 flex items-start gap-3 no-print">
          <ShieldAlert className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-rose-900">
              Security Warning: Revoked QR Tag Scanned
            </h4>
            <p className="text-xs text-rose-800 mt-0.5">
              Token <span className="font-mono font-bold">{scannedToken}</span> was disabled and replaced. Replace the physical hang-tag with the active QR code shown below ({garment.qrToken}).
            </p>
          </div>
        </div>
      )}

      {!garment.qrEnabled && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 no-print">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900">
            This garment's QR tag is currently <strong>disabled</strong>. Use QR Tag Management to re-enable or generate a new tag.
          </p>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        {/* Left: Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="overflow-hidden p-2 bg-[#FBF9F5]">
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#F7F4EE]">
              <img
                src={garment.photos[selectedPhoto] || garment.photos[0]}
                alt={garment.name}
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute top-3 left-3 flex gap-2">
                <StatusBadge status={garment.status} />
                <ConditionBadge condition={garment.condition} />
              </div>
            </div>
          </Card>

          {garment.photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {garment.photos.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedPhoto(idx)}
                  className={`h-20 w-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    selectedPhoto === idx ? 'border-[#C6A16B]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={p} alt="thumb" className="h-full w-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}

          {/* Quick QR Hang-Tag Card */}
          <Card className="p-5 flex flex-col items-center bg-[#FBF9F5]">
            <QRHangTag garment={garment} compact />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
                <Printer className="h-3.5 w-3.5" /> Print Hang-Tag
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setRegenOpen(true)}>
                <RefreshCw className="h-3.5 w-3.5" /> Replace Lost QR
              </Button>
            </div>
            <p className="text-[10px] text-[#8E8A80] mt-2">
              Printed {garment.qrPrintCount} time(s) · Generated {formatDate(garment.qrGeneratedAt)}
            </p>
          </Card>
        </div>

        {/* Right: Specifications, Actions, History */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold bg-[#18243A] text-[#DFC59A] px-2.5 py-1 rounded-lg">
                {garment.id}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A6824E]">
                {garment.category} · {garment.subcategory}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18243A]">
              {garment.name}
            </h1>
            <p className="text-sm text-[#5A5A60] mt-2 leading-relaxed">{garment.description}</p>

            {/* Pricing Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-[#EFEAE0]">
              <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#EAE2D3]">
                <p className="text-[10px] uppercase tracking-wider text-[#6B675E] font-semibold">
                  Rental Tariff
                </p>
                <p className="font-display text-3xl font-bold text-[#18243A] mt-0.5">
                  {formatINR(garment.rentalPrice)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#EAE2D3]">
                <p className="text-[10px] uppercase tracking-wider text-[#6B675E] font-semibold">
                  Security Deposit
                </p>
                <p className="font-display text-3xl font-bold text-[#A6824E] mt-0.5">
                  {formatINR(garment.securityDeposit)}
                </p>
              </div>
              {isAdmin ? (
                <div className="p-3.5 rounded-xl bg-[#18243A] text-white col-span-2 sm:col-span-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#C6A16B] font-semibold flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Purchase Cost
                  </p>
                  <p className="font-display text-3xl font-bold mt-0.5">
                    {formatINR(garment.purchasePrice)}
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#EAE2D3] col-span-2 sm:col-span-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#6B675E] font-semibold">
                    Total Rentals
                  </p>
                  <p className="font-display text-3xl font-bold text-[#18243A] mt-0.5">
                    {garment.totalRentals}×
                  </p>
                </div>
              )}
            </div>

            {/* Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-4 mt-5 text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Size</p>
                <p className="font-semibold text-[#18243A]">{garment.size}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Color</p>
                <p className="font-semibold text-[#18243A]">{garment.color}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Designer / Brand</p>
                <p className="font-semibold text-[#18243A]">{garment.brand || 'Clothing Rental Software'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80] flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#C6A16B]" /> Vault / Rack
                </p>
                <p className="font-semibold text-[#18243A]">{garment.rackLocation || 'Main Showroom'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80] flex items-center gap-1">
                  <Tag className="h-3 w-3 text-[#C6A16B]" /> Active QR Token
                </p>
                <p className="font-mono text-xs font-semibold text-[#18243A]">{garment.qrToken}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8E8A80]">Total Rentals</p>
                <p className="font-semibold text-[#18243A]">{garment.totalRentals} completed</p>
              </div>
            </div>

            {garment.notes && (
              <div className="mt-4 rounded-xl bg-[#F7F4EE] border border-[#E7E0D3] p-3 text-xs text-[#4A4950]">
                <strong className="text-[#18243A]">Showroom Notes:</strong> {garment.notes}
              </div>
            )}
          </Card>

          {/* Workflow Action Panel */}
          <Card className="p-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8C7B5E] mb-3">
              Quick Garment Actions
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="gold"
                size="sm"
                onClick={() => navigate('bookings', { bookingPrefillGarmentId: garment.id })}
              >
                <CalendarPlus className="h-4 w-4" /> Create Booking
              </Button>
              <Button
                size="sm"
                onClick={() => navigate('returns')}
              >
                <Send className="h-4 w-4" /> Issue Garment
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('returns')}
              >
                <RotateCcw className="h-4 w-4" /> Process Return
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSendToCleaning}
              >
                <Sparkles className="h-4 w-4 text-amber-600" /> Send for Cleaning
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  markGarmentStatus(garment.id, 'Available', `${garment.name} repaired and passed QC.`)
                }
              >
                <Wrench className="h-4 w-4 text-sky-700" /> Mark Repaired
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => markGarmentStatus(garment.id, 'Available')}
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Mark Available
              </Button>
            </div>
          </Card>

          {/* Upcoming Booking */}
          {upcomingBooking && (
            <Card className="border-[#C6A16B]/50 bg-[#FBF9F5]">
              <CardHeader>
                <div>
                  <CardTitle className="text-sm">Active / Upcoming Booking</CardTitle>
                  <p className="text-xs text-[#6B675E] font-mono mt-0.5">{upcomingBooking.id}</p>
                </div>
                <StatusBadge status={upcomingBooking.status} />
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-[#8E8A80]">Customer</p>
                  <p className="font-semibold text-[#18243A]">
                    {customers.find((c) => c.id === upcomingBooking.customerId)?.name || 'Guest'}
                  </p>
                </div>
                <div>
                  <p className="text-[#8E8A80]">Pickup</p>
                  <p className="font-semibold text-[#18243A]">{formatDate(upcomingBooking.pickupDate)}</p>
                </div>
                <div>
                  <p className="text-[#8E8A80]">Event Date</p>
                  <p className="font-semibold text-[#18243A]">{formatDate(upcomingBooking.eventDate)}</p>
                </div>
                <div>
                  <p className="text-[#8E8A80]">Return Due</p>
                  <p className="font-semibold text-[#18243A]">
                    {formatDate(upcomingBooking.expectedReturnDate)}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Rental History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="h-4 w-4 text-[#C6A16B]" /> Rental History ({garmentBookings.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {garmentBookings.length === 0 ? (
                <p className="text-xs text-[#6B675E] py-3">No bookings recorded yet for this piece.</p>
              ) : (
                garmentBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FBF9F5] border border-[#EFEAE0] text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#18243A]">
                        {customers.find((c) => c.id === b.customerId)?.name || 'Guest'}
                        <span className="font-mono text-[10px] text-[#8E8A80] ml-2">{b.id}</span>
                      </p>
                      <p className="text-[11px] text-[#6B675E]">
                        {formatDate(b.pickupDate)} → {formatDate(b.expectedReturnDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#18243A]">{formatINR(b.rentalAmount)}</span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Cleaning / Care Logs */}
          {garmentCleaning.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-[#C6A16B]" /> Cleaning & Maintenance Log
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {garmentCleaning.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FBF9F5] border border-[#EFEAE0] text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#18243A]">{c.vendorOrType}</p>
                      <p className="text-[11px] text-[#6B675E]">
                        {formatDate(c.cleaningDate)} · {c.staffMember}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#18243A]">{formatINR(c.cost)}</span>
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Print Hang-Tag Modal */}
      <Modal
        open={printOpen}
        onOpenChange={setPrintOpen}
        title="Printable QR Hang-Tag"
        subtitle="Ready to print on 300gsm luxury matte card stock."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPrintOpen(false)}>
              Close
            </Button>
            <Button variant="gold" onClick={handlePrintTag}>
              <Printer className="h-4 w-4" /> Print Hang-Tag
            </Button>
          </>
        }
      >
        <div className="flex justify-center py-2">
          <QRHangTag garment={garment} />
        </div>
      </Modal>

      <ConfirmDialog
        open={regenOpen}
        onOpenChange={setRegenOpen}
        title="Disable Lost QR Tag & Regenerate?"
        description="This immediately revokes the current QR token so any lost or damaged tag stops working. A new unique token and QR code will be generated."
        confirmLabel="Revoke & Regenerate QR"
        onConfirm={() => regenerateQRToken(garment.id, 'Lost or damaged hang-tag replaced')}
      />
    </div>
  );
};
