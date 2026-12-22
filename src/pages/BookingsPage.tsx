import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Printer,
  ChevronLeft,
  ChevronRight,
  FileText,
  UserPlus,
  Calendar,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useStore } from '@/context/StoreContext';
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
  EmptyState,
} from '@/components/ui/primitives';
import {
  BOOKING_STATUSES,
  type Booking,
  type BookingStatus,
  type PaymentRecord,
} from '@/types';
import {
  addDaysISO,
  buildGarmentQRUrl,
  checkBookingOverlap,
  formatDate,
  formatINR,
  getBookingBalance,
  todayISO,
} from '@/lib/utils';

const WIZARD_STEPS = [
  'Customer',
  'Garment',
  'Availability',
  'Event Date',
  'Pickup Date',
  'Return Date',
  'Pricing',
  'Advance Pay',
  'Confirm',
  'Receipt',
];

export const BookingsPage: React.FC = () => {
  const {
    bookings,
    customers,
    garments,
    settings,
    nav,
    createBooking,
    updateBookingStatus,
    addCustomer,
    recordPayment,
  } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [wizardOpen, setWizardOpen] = useState(() => !!nav.bookingPrefillGarmentId);
  const [step, setStep] = useState(() => (nav.bookingPrefillGarmentId ? 0 : 0));
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);

  // Wizard state
  const [customerSearch, setCustomerSearch] = useState('');
  const [garmentSearch, setGarmentSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [selectedGarmentId, setSelectedGarmentId] = useState(
    nav.bookingPrefillGarmentId || garments.find((g) => g.status === 'Available')?.id || garments[0]?.id || ''
  );
  const [eventDate, setEventDate] = useState(addDaysISO(todayISO(), 7));
  const [pickupDate, setPickupDate] = useState(addDaysISO(todayISO(), 6));
  const [expectedReturnDate, setExpectedReturnDate] = useState(addDaysISO(todayISO(), 9));
  const [discount, setDiscount] = useState(0);
  const [advancePaid, setAdvancePaid] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['method']>('UPI');
  const [notes, setNotes] = useState('');
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>('Confirmed');
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [wizardError, setWizardError] = useState<string | null>(null);

  // Quick inline customer registration
  const [newCustName, setNewCustName] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');
  const [showQuickCust, setShowQuickCust] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const selectedGarment = garments.find((g) => g.id === selectedGarmentId);

  const conflict = useMemo(() => {
    if (!selectedGarmentId || !pickupDate || !expectedReturnDate) return null;
    return checkBookingOverlap(bookings, selectedGarmentId, pickupDate, expectedReturnDate);
  }, [bookings, selectedGarmentId, pickupDate, expectedReturnDate]);

  const filteredBookings = useMemo(
    () =>
      bookings.filter((b) => {
        if (statusFilter !== 'All' && b.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const c = customers.find((x) => x.id === b.customerId);
          const g = garments.find((x) => x.id === b.garmentId);
          return (
            b.id.toLowerCase().includes(q) ||
            (c?.name.toLowerCase().includes(q) ?? false) ||
            (c?.mobile.includes(q) ?? false) ||
            (g?.name.toLowerCase().includes(q) ?? false) ||
            (g?.id.toLowerCase().includes(q) ?? false)
          );
        }
        return true;
      }),
    [bookings, customers, garments, search, statusFilter]
  );

  const openNewWizard = () => {
    const firstAvail = garments.find((g) => g.status === 'Available') || garments[0];
    setSelectedCustomerId(customers[0]?.id || '');
    setSelectedGarmentId(firstAvail?.id || '');
    setEventDate(addDaysISO(todayISO(), 7));
    setPickupDate(addDaysISO(todayISO(), 6));
    setExpectedReturnDate(addDaysISO(todayISO(), 9));
    setDiscount(0);
    setAdvancePaid(Math.round((firstAvail?.rentalPrice || 0) * 0.5));
    setNotes('');
    setBookingStatus('Confirmed');
    setCreatedBooking(null);
    setWizardError(null);
    setStep(0);
    setWizardOpen(true);
  };

  const handleConfirmBooking = () => {
    if (!selectedCustomer || !selectedGarment) return;
    if (conflict && bookingStatus !== 'Enquiry') {
      setWizardError(`Cannot confirm: overlapping booking ${conflict.id} exists.`);
      return;
    }
    setWizardError(null);
    const res = createBooking({
      customerId: selectedCustomer.id,
      garmentId: selectedGarment.id,
      eventDate,
      pickupDate,
      expectedReturnDate,
      rentalAmount: selectedGarment.rentalPrice,
      securityDeposit: selectedGarment.securityDeposit,
      advancePaid,
      discount,
      status: bookingStatus,
      notes,
      paymentMethod,
    });
    if (res.error) {
      setWizardError(res.error);
      return;
    }
    if (res.booking) {
      setCreatedBooking(res.booking);
      setStep(9);
    }
  };

  const netRental = (selectedGarment?.rentalPrice || 0) - discount;
  const remainingRental = Math.max(0, netRental - advancePaid);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Showroom Reservations"
        title="Bookings Management"
        description="Guided 10-step showroom booking workflow with automatic double-booking prevention, advance payment tracking, and printable receipts."
        actions={
          <Button variant="gold" onClick={openNewWizard}>
            <Plus className="h-4 w-4" /> New Showroom Booking
          </Button>
        }
      />

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2 no-print">
        {['All', ...BOOKING_STATUSES].map((s) => {
          const count = s === 'All' ? bookings.length : bookings.filter((b) => b.status === s).length;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                statusFilter === s
                  ? 'bg-[#18243A] text-[#DFC59A] border-[#18243A]'
                  : 'bg-white text-[#5A5A60] border-[#E5DEC9] hover:border-[#C6A16B]'
              }`}
            >
              {s} ({count})
            </button>
          );
        })}
      </div>

      {/* Search */}
      <Card className="p-3.5 no-print">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ID, customer name, mobile, or garment..."
            className="pl-10"
          />
        </div>
      </Card>

      {/* Bookings Table */}
      {filteredBookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Try another status filter or create a new showroom booking."
          action={<Button onClick={openNewWizard}>Create Booking</Button>}
        />
      ) : (
        <Card className="overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                  <th className="py-3 px-4 text-left font-semibold">Booking / Garment</th>
                  <th className="py-3 px-3 text-left font-semibold">Customer</th>
                  <th className="py-3 px-3 text-left font-semibold">Event & Rental Window</th>
                  <th className="py-3 px-3 text-right font-semibold">Balance</th>
                  <th className="py-3 px-3 text-left font-semibold">Status</th>
                  <th className="py-3 px-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {filteredBookings.map((b) => {
                  const g = garments.find((x) => x.id === b.garmentId);
                  const c = customers.find((x) => x.id === b.customerId);
                  const bal = getBookingBalance(b);
                  return (
                    <tr key={b.id} className="hover:bg-[#FBF9F5] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {g && (
                            <img
                              src={g.photos[0]}
                              alt={g.name}
                              className="h-12 w-9 rounded-lg object-cover object-top border border-[#E7E0D3] shrink-0"
                            />
                          )}
                          <div>
                            <p className="font-mono text-[11px] font-bold text-[#A6824E]">{b.id}</p>
                            <p className="font-semibold text-[#18243A] text-xs">
                              {g?.name || b.garmentId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <p className="font-semibold text-[#18243A]">{c?.name || 'Guest'}</p>
                        <p className="text-[11px] text-[#6B675E]">{c?.mobile}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#4A4950]">
                        <p className="font-semibold text-[#18243A] flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#C6A16B]" /> Event: {formatDate(b.eventDate)}
                        </p>
                        <p className="text-[11px] text-[#6B675E]">
                          {formatDate(b.pickupDate)} → {formatDate(b.expectedReturnDate)}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right text-xs whitespace-nowrap">
                        <p className="font-bold text-[#18243A]">{formatINR(b.rentalAmount)}</p>
                        <p className={bal > 0 ? 'text-[11px] font-semibold text-rose-600' : 'text-[11px] text-emerald-700'}>
                          {bal > 0 ? `Due ${formatINR(bal)}` : 'Paid'}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <Select
                          value={b.status}
                          onChange={(e) => updateBookingStatus(b.id, e.target.value as BookingStatus)}
                          className="h-8 text-xs w-[148px]"
                        >
                          {BOOKING_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        {bal > 0 && b.status !== 'Cancelled' && (
                          <Button
                            variant="subtle"
                            size="sm"
                            onClick={() =>
                              recordPayment({
                                bookingId: b.id,
                                customerId: b.customerId,
                                amount: bal,
                                type: 'Balance',
                                method: 'UPI',
                                note: 'Quick balance settlement',
                              })
                            }
                          >
                            Pay Due
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReceiptBooking(b)}
                        >
                          <FileText className="h-3.5 w-3.5" /> Receipt
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* 10-Step Showroom Booking Wizard Modal */}
      <Modal
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        title="Showroom Booking Wizard"
        subtitle={`Step ${step + 1} of 10 — ${WIZARD_STEPS[step]}`}
        size="xl"
        footer={
          step < 9 ? (
            <div className="w-full flex items-center justify-between gap-2">
              <Button
                variant="outline"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
              <div className="flex items-center gap-2">
                {step === 8 ? (
                  <Button variant="gold" onClick={handleConfirmBooking}>
                    <CheckCircle2 className="h-4 w-4" /> Confirm Booking & Generate Receipt
                  </Button>
                ) : (
                  <Button
                    disabled={
                      (step === 0 && !selectedCustomerId) ||
                      (step === 1 && !selectedGarmentId) ||
                      (step === 2 && !!conflict && bookingStatus !== 'Enquiry')
                    }
                    onClick={() => {
                      if (step === 1 && selectedGarment) {
                        setAdvancePaid(Math.round(selectedGarment.rentalPrice * (settings.defaultDepositPercent / 100)));
                      }
                      setStep((s) => Math.min(9, s + 1));
                    }}
                  >
                    Next Step <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              <Button variant="outline" onClick={() => setWizardOpen(false)}>
                Done
              </Button>
              <Button variant="gold" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Receipt
              </Button>
            </>
          )
        }
      >
        {/* Stepper Progress Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-4 mb-5 border-b border-[#EFEAE0] no-print">
          {WIZARD_STEPS.map((label, idx) => (
            <button
              key={label}
              onClick={() => idx < 9 && idx <= step && setStep(idx)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                idx === step
                  ? 'bg-[#18243A] text-[#DFC59A]'
                  : idx < step
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-[#F7F4EE] text-[#8E8A80]'
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>

        {wizardError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {wizardError}
          </div>
        )}

        {/* Step 1: Select Customer */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customer by name or mobile..."
              />
              <Button variant="outline" onClick={() => setShowQuickCust((v) => !v)}>
                <UserPlus className="h-4 w-4" /> New
              </Button>
            </div>

            {showQuickCust && (
              <div className="rounded-xl bg-[#FBF9F5] border border-[#C6A16B]/50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <Label required>Full Name</Label>
                  <Input
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="e.g. Meet Patel"
                  />
                </div>
                <div>
                  <Label required>Mobile</Label>
                  <Input
                    value={newCustMobile}
                    onChange={(e) => setNewCustMobile(e.target.value)}
                    placeholder="+91 98..."
                  />
                </div>
                <Button
                  variant="gold"
                  onClick={() => {
                    if (!newCustName.trim() || !newCustMobile.trim()) return;
                    const created = addCustomer({
                      name: newCustName.trim(),
                      mobile: newCustMobile.trim(),
                      email: '',
                      address: 'Nikol',
                      city: 'Ahmedabad',
                      notes: 'Registered during showroom booking.',
                    });
                    setSelectedCustomerId(created.id);
                    setShowQuickCust(false);
                    setNewCustName('');
                    setNewCustMobile('');
                  }}
                >
                  Save & Select
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {customers
                .filter(
                  (c) =>
                    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                    c.mobile.includes(customerSearch)
                )
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(c.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedCustomerId === c.id
                        ? 'border-[#C6A16B] bg-[#C6A16B]/10 ring-1 ring-[#C6A16B]'
                        : 'border-[#EAE2D3] bg-white hover:border-[#C6A16B]'
                    }`}
                  >
                    <p className="font-semibold text-sm text-[#18243A]">{c.name}</p>
                    <p className="text-xs text-[#6B675E]">{c.mobile} · {c.city}</p>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Step 2: Select Garment */}
        {step === 1 && (
          <div className="space-y-4">
            <Input
              value={garmentSearch}
              onChange={(e) => setGarmentSearch(e.target.value)}
              placeholder="Search garment name, ID, or category..."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {garments
                .filter(
                  (g) =>
                    g.status !== 'Archived' &&
                    (g.name.toLowerCase().includes(garmentSearch.toLowerCase()) ||
                      g.id.toLowerCase().includes(garmentSearch.toLowerCase()) ||
                      g.category.toLowerCase().includes(garmentSearch.toLowerCase()))
                )
                .map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGarmentId(g.id)}
                    className={`flex gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedGarmentId === g.id
                        ? 'border-[#C6A16B] bg-[#C6A16B]/10 ring-1 ring-[#C6A16B]'
                        : 'border-[#EAE2D3] bg-white hover:border-[#C6A16B]'
                    }`}
                  >
                    <img
                      src={g.photos[0]}
                      alt={g.name}
                      className="h-20 w-16 rounded-lg object-cover object-top shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] font-bold text-[#A6824E]">{g.id}</p>
                      <p className="text-xs font-semibold text-[#18243A] line-clamp-1">{g.name}</p>
                      <p className="text-[11px] text-[#6B675E]">{g.size} · {formatINR(g.rentalPrice)}</p>
                      <div className="mt-1"><StatusBadge status={g.status} /></div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Step 3: Check Availability */}
        {step === 2 && selectedGarment && (
          <div className="space-y-4">
            <div className="flex gap-4 p-4 rounded-2xl bg-[#FBF9F5] border border-[#EAE2D3]">
              <img
                src={selectedGarment.photos[0]}
                alt={selectedGarment.name}
                className="h-28 w-22 rounded-xl object-cover object-top"
              />
              <div>
                <p className="font-mono text-xs text-[#A6824E] font-bold">{selectedGarment.id}</p>
                <h4 className="font-display text-2xl font-semibold text-[#18243A]">
                  {selectedGarment.name}
                </h4>
                <div className="mt-1"><StatusBadge status={selectedGarment.status} /></div>
                <p className="text-xs text-[#6B675E] mt-2">
                  Quickly pick event/rental dates to verify no overlap with existing reservations.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Test Pickup Date</Label>
                <Input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
              </div>
              <div>
                <Label>Test Return Date</Label>
                <Input
                  type="date"
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                />
              </div>
            </div>
            {conflict ? (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                <div className="text-xs text-rose-900">
                  <p className="font-bold">Overlapping Booking Detected ({conflict.id})</p>
                  <p className="mt-0.5">
                    This piece is already booked from {formatDate(conflict.pickupDate)} to{' '}
                    {formatDate(conflict.expectedReturnDate)}. Adjust dates or go back to select another outfit.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex gap-3 items-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                <p className="text-xs text-emerald-900 font-medium">
                  No date conflicts! <strong>{selectedGarment.name}</strong> is available for your selected rental window.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Event Date */}
        {step === 3 && (
          <div className="max-w-md space-y-4">
            <Label required>Customer's Event / Function Date</Label>
            <Input
              type="date"
              value={eventDate}
              onChange={(e) => {
                const val = e.target.value;
                setEventDate(val);
                setPickupDate(addDaysISO(val, -1));
                setExpectedReturnDate(addDaysISO(val, settings.rentalDurationDays - 1));
              }}
            />
            <p className="text-xs text-[#6B675E]">
              Pickup defaults to 1 day before the event, with a {settings.rentalDurationDays}-day rental window.
            </p>
          </div>
        )}

        {/* Step 5: Pickup Date */}
        {step === 4 && (
          <div className="max-w-md space-y-4">
            <Label required>Showroom Pickup Date</Label>
            <Input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
            <p className="text-xs text-[#6B675E]">
              Staff will steam-press and hang this piece in the pickup bay by morning.
            </p>
          </div>
        )}

        {/* Step 6: Return Date */}
        {step === 5 && (
          <div className="max-w-md space-y-4">
            <Label required>Expected Return Date</Label>
            <Input
              type="date"
              value={expectedReturnDate}
              onChange={(e) => setExpectedReturnDate(e.target.value)}
            />
            {conflict && (
              <p className="text-xs text-rose-600 font-semibold">
                Warning: Overlaps with {conflict.id} ({conflict.pickupDate} → {conflict.expectedReturnDate})
              </p>
            )}
          </div>
        )}

        {/* Step 7: Calculate Rental & Deposit */}
        {step === 6 && selectedGarment && (
          <div className="space-y-4 max-w-lg">
            <div className="rounded-2xl bg-[#FBF9F5] border border-[#EAE2D3] p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B675E]">Rental Tariff ({selectedGarment.name})</span>
                <span className="font-semibold text-[#18243A]">{formatINR(selectedGarment.rentalPrice)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6B675E]">Showroom Discount (₹)</span>
                <Input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                  className="w-32 text-right"
                />
              </div>
              <div className="gold-divider my-2" />
              <div className="flex justify-between font-bold text-[#18243A]">
                <span>Net Rental Payable</span>
                <span>{formatINR(netRental)}</span>
              </div>
              <div className="flex justify-between text-[#A6824E] font-semibold">
                <span>Refundable Security Deposit</span>
                <span>{formatINR(selectedGarment.securityDeposit)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 8: Advance Payment */}
        {step === 7 && (
          <div className="space-y-4 max-w-lg">
            <div>
              <Label>Advance Payment Collected (₹)</Label>
              <Input
                type="number"
                value={advancePaid}
                onChange={(e) => setAdvancePaid(Math.max(0, Number(e.target.value)))}
              />
            </div>
            <div>
              <Label>Payment Method</Label>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentRecord['method'])}
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card (Debit / Credit)</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </Select>
            </div>
            <div>
              <Label>Initial Booking Status</Label>
              <Select
                value={bookingStatus}
                onChange={(e) => setBookingStatus(e.target.value as BookingStatus)}
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Advance Paid">Advance Paid</option>
                <option value="Ready for Pickup">Ready for Pickup</option>
                <option value="Enquiry">Enquiry (Hold without blocking)</option>
              </Select>
            </div>
            <div className="rounded-xl bg-[#FBF9F5] p-3 text-xs flex justify-between">
              <span className="text-[#6B675E]">Balance Remaining at Pickup:</span>
              <strong className="text-[#18243A]">{formatINR(remainingRental)}</strong>
            </div>
          </div>
        )}

        {/* Step 9: Review & Confirm */}
        {step === 8 && selectedCustomer && selectedGarment && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <Card className="p-4 bg-[#FBF9F5]">
                <p className="text-[10px] uppercase tracking-wider text-[#A6824E] font-bold">Customer</p>
                <p className="font-semibold text-[#18243A] mt-1">{selectedCustomer.name}</p>
                <p className="text-xs text-[#6B675E]">{selectedCustomer.mobile}</p>
              </Card>
              <Card className="p-4 bg-[#FBF9F5]">
                <p className="text-[10px] uppercase tracking-wider text-[#A6824E] font-bold">Garment</p>
                <p className="font-semibold text-[#18243A] mt-1">{selectedGarment.name}</p>
                <p className="text-xs font-mono text-[#6B675E]">{selectedGarment.id}</p>
              </Card>
              <Card className="p-4 bg-[#FBF9F5]">
                <p className="text-[10px] uppercase tracking-wider text-[#A6824E] font-bold">Schedule</p>
                <p className="text-xs text-[#18243A] mt-1">
                  Event: <strong>{formatDate(eventDate)}</strong>
                </p>
                <p className="text-xs text-[#6B675E]">
                  Pickup {formatDate(pickupDate)} → Return {formatDate(expectedReturnDate)}
                </p>
              </Card>
              <Card className="p-4 bg-[#18243A] text-white">
                <p className="text-[10px] uppercase tracking-wider text-[#C6A16B] font-bold">Payment Summary</p>
                <p className="text-xs mt-1">Net Rental: <strong>{formatINR(netRental)}</strong></p>
                <p className="text-xs">Advance: <strong>{formatINR(advancePaid)}</strong> ({paymentMethod})</p>
                <p className="text-xs text-[#DFC59A]">Balance Due: <strong>{formatINR(remainingRental)}</strong></p>
              </Card>
            </div>
            <div>
              <Label>Showroom Notes / Fitting Instructions</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Blouse size, sleeve adjustment, dupatta styling, venue..."
              />
            </div>
          </div>
        )}

        {/* Step 10: Generated Booking Receipt */}
        {step === 9 && createdBooking && (
          <BookingReceipt booking={createdBooking} />
        )}
      </Modal>

      {/* View Receipt Modal for existing booking */}
      <Modal
        open={!!receiptBooking}
        onOpenChange={(o) => !o && setReceiptBooking(null)}
        title={`Booking Receipt — ${receiptBooking?.id}`}
        subtitle={`Official ${settings.businessName} Showroom Confirmation`}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setReceiptBooking(null)}>
              Close
            </Button>
            <Button variant="gold" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print Receipt
            </Button>
          </>
        }
      >
        {receiptBooking && <BookingReceipt booking={receiptBooking} />}
      </Modal>
    </div>
  );
};

const BookingReceipt: React.FC<{ booking: Booking }> = ({ booking }) => {
  const { customers, garments, settings } = useStore();
  const customer = customers.find((c) => c.id === booking.customerId);
  const garment = garments.find((g) => g.id === booking.garmentId);
  const totalNet = booking.rentalAmount - booking.discount + booking.lateFee + booking.damageCharge;
  const totalPaid = booking.advancePaid + booking.balancePaid;
  const due = Math.max(0, totalNet - totalPaid);

  return (
    <div className="receipt-sheet rounded-2xl border-2 border-[#C6A16B] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE0] pb-4">
        <div>
          <p className="font-display text-3xl font-bold tracking-[0.14em] text-[#18243A]">
            {settings.businessName}
          </p>
          <p className="text-xs text-[#A6824E] font-semibold uppercase tracking-widest">
            {settings.tagline}
          </p>
          <p className="text-xs text-[#6B675E] mt-1">{settings.address}, {settings.city}</p>
          <p className="text-xs text-[#6B675E]">Ph: {settings.phone} · GST: {settings.gstNumber}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest text-[#8E8A80]">Booking Receipt</p>
          <p className="font-mono text-lg font-bold text-[#18243A]">{booking.id}</p>
          <div className="mt-1"><StatusBadge status={booking.status} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-xs">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#8E8A80] font-semibold">Billed To</p>
          <p className="font-bold text-sm text-[#18243A] mt-0.5">{customer?.name}</p>
          <p className="text-[#6B675E]">{customer?.mobile}</p>
          <p className="text-[#6B675E]">{customer?.address}, {customer?.city}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#8E8A80] font-semibold">Rental Window</p>
          <p className="mt-0.5">Event: <strong className="text-[#18243A]">{formatDate(booking.eventDate)}</strong></p>
          <p>Pickup: <strong>{formatDate(booking.pickupDate)}</strong></p>
          <p>Return: <strong>{formatDate(booking.expectedReturnDate)}</strong></p>
        </div>
        {garment && (
          <div className="flex sm:justify-end items-center gap-3">
            <QRCodeSVG
              value={buildGarmentQRUrl(garment.id, garment.qrToken)}
              size={68}
              fgColor="#18243A"
            />
          </div>
        )}
      </div>

      <table className="w-full text-xs border-y border-[#EFEAE0]">
        <thead>
          <tr className="bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
            <th className="py-2 px-3 text-left">Description</th>
            <th className="py-2 px-3 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EDE3]">
          <tr>
            <td className="py-2.5 px-3">
              <strong className="text-[#18243A]">{garment?.name || booking.garmentId}</strong>
              <span className="font-mono text-[#8E8A80] ml-2">({booking.garmentId})</span>
            </td>
            <td className="py-2.5 px-3 text-right font-semibold">{formatINR(booking.rentalAmount)}</td>
          </tr>
          {booking.discount > 0 && (
            <tr>
              <td className="py-2 px-3 text-emerald-700">Showroom Discount</td>
              <td className="py-2 px-3 text-right text-emerald-700">- {formatINR(booking.discount)}</td>
            </tr>
          )}
          {booking.lateFee > 0 && (
            <tr>
              <td className="py-2 px-3 text-rose-700">Late Return Fee</td>
              <td className="py-2 px-3 text-right text-rose-700">{formatINR(booking.lateFee)}</td>
            </tr>
          )}
          {booking.damageCharge > 0 && (
            <tr>
              <td className="py-2 px-3 text-rose-700">Damage / Accessory Charge</td>
              <td className="py-2 px-3 text-right text-rose-700">{formatINR(booking.damageCharge)}</td>
            </tr>
          )}
          <tr>
            <td className="py-2 px-3 text-[#6B675E]">Refundable Security Deposit (collected at pickup)</td>
            <td className="py-2 px-3 text-right font-medium text-[#A6824E]">
              {formatINR(booking.securityDeposit)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="flex flex-col sm:flex-row justify-between gap-4 text-xs">
        <p className="text-[#6B675E] max-w-sm leading-relaxed">{settings.rentalTerms}</p>
        <div className="sm:w-56 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#6B675E]">Total Paid</span>
            <span className="font-semibold text-emerald-700">{formatINR(totalPaid)}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-[#18243A] border-t border-[#EAE2D3] pt-1.5">
            <span>Balance Due</span>
            <span>{formatINR(due)}</span>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] font-medium text-[#A6824E] pt-3 border-t border-[#EFEAE0]">
        {settings.receiptFooter}
      </p>
    </div>
  );
};
