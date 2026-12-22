import React, { useMemo, useState } from 'react';
import {
  Send,
  RotateCcw,
  QrCode,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Search,
} from 'lucide-react';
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
import type { Booking, CleaningRecord, GarmentCondition, PaymentRecord } from '@/types';
import { daysBetween, formatDate, formatINR, getBookingBalance, todayISO } from '@/lib/utils';

const CONDITIONS: GarmentCondition[] = ['Mint', 'Excellent', 'Good', 'Fair', 'Needs Repair'];

export const ReturnsPage: React.FC = () => {
  const {
    bookings,
    garments,
    customers,
    settings,
    issueGarment,
    returnGarment,
    setQuickScanOpen,
  } = useStore();

  const [tab, setTab] = useState<'issue' | 'return' | 'completed'>('issue');
  const [search, setSearch] = useState('');

  // Issue modal state
  const [issueBooking, setIssueBooking] = useState<Booking | null>(null);
  const [issueCondition, setIssueCondition] = useState<GarmentCondition>('Mint');
  const [issueBalance, setIssueBalance] = useState(0);
  const [issueMethod, setIssueMethod] = useState<PaymentRecord['method']>('UPI');
  const [issueNotes, setIssueNotes] = useState('');
  const [issuePhotos, setIssuePhotos] = useState<string[]>([]);

  // Return modal state
  const [returnBooking, setReturnBooking] = useState<Booking | null>(null);
  const [returnDate, setReturnDate] = useState(todayISO());
  const [returnCondition, setReturnCondition] = useState<GarmentCondition>('Excellent');
  const [missingAcc, setMissingAcc] = useState('');
  const [lateFee, setLateFee] = useState(0);
  const [damageCharge, setDamageCharge] = useState(0);
  const [returnNotes, setReturnNotes] = useState('');
  const [sendToCleaning, setSendToCleaning] = useState(true);
  const [cleaningType, setCleaningType] = useState<CleaningRecord['vendorOrType']>('Premium Dry Cleaner');
  const [returnPhotos, setReturnPhotos] = useState<string[]>([]);

  const readyToIssue = useMemo(
    () =>
      bookings.filter(
        (b) => ['Confirmed', 'Advance Paid', 'Ready for Pickup'].includes(b.status)
      ),
    [bookings]
  );

  const awaitingReturn = useMemo(
    () =>
      bookings.filter((b) => b.status === 'Issued' || b.status === 'Overdue'),
    [bookings]
  );

  const returnedList = useMemo(
    () => bookings.filter((b) => b.status === 'Returned'),
    [bookings]
  );

  const currentList = (tab === 'issue' ? readyToIssue : tab === 'return' ? awaitingReturn : returnedList).filter(
    (b) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const g = garments.find((x) => x.id === b.garmentId);
      const c = customers.find((x) => x.id === b.customerId);
      return (
        b.id.toLowerCase().includes(q) ||
        (g?.name.toLowerCase().includes(q) ?? false) ||
        (g?.id.toLowerCase().includes(q) ?? false) ||
        (c?.name.toLowerCase().includes(q) ?? false)
      );
    }
  );

  const openIssue = (b: Booking) => {
    const g = garments.find((x) => x.id === b.garmentId);
    setIssueBooking(b);
    setIssueCondition(g?.condition || 'Mint');
    setIssueBalance(getBookingBalance(b));
    setIssueMethod('UPI');
    setIssueNotes('');
    setIssuePhotos([]);
  };

  const openReturn = (b: Booking) => {
    setReturnBooking(b);
    const today = todayISO();
    setReturnDate(today);
    const overdueDays = Math.max(0, daysBetween(b.expectedReturnDate, today));
    setLateFee(overdueDays * settings.lateFeePerDay);
    setReturnCondition('Excellent');
    setMissingAcc('');
    setDamageCharge(0);
    setReturnNotes('');
    setSendToCleaning(true);
    setCleaningType('Premium Dry Cleaner');
    setReturnPhotos([]);
  };

  const handlePhotoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    Array.from(e.target.files || []).forEach((file) => {
      const r = new FileReader();
      r.onload = () => {
        if (typeof r.result === 'string') setter((prev) => [...prev, r.result as string]);
      };
      r.readAsDataURL(file);
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Handover & Inspection Desk"
        title="Issue, Returns & Exchanges"
        description="Verify customers, upload handover/return photos, inspect condition, assess late/damage fees, and automatically route returned outfits to cleaning."
        actions={
          <Button variant="gold" onClick={() => setQuickScanOpen(true)}>
            <QrCode className="h-4 w-4" /> Scan QR to Issue / Return
          </Button>
        }
      />

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#E5DEC9] bg-white p-1 shadow-xs">
          {[
            { id: 'issue', label: 'Ready to Issue', count: readyToIssue.length },
            { id: 'return', label: 'Out / Awaiting Return', count: awaitingReturn.length },
            { id: 'completed', label: 'Returned History', count: returnedList.length },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'issue' | 'return' | 'completed')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === t.id
                  ? 'bg-[#18243A] text-[#DFC59A]'
                  : 'text-[#6B675E] hover:text-[#18243A]'
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter booking, garment or client..."
            className="pl-10"
          />
        </div>
      </div>

      {currentList.length === 0 ? (
        <EmptyState
          title="Queue is clear"
          description="No garments are currently waiting in this stage."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentList.map((b) => {
            const g = garments.find((x) => x.id === b.garmentId);
            const c = customers.find((x) => x.id === b.customerId);
            const bal = getBookingBalance(b);
            const overdueDays =
              b.status === 'Issued' || b.status === 'Overdue'
                ? Math.max(0, daysBetween(b.expectedReturnDate, todayISO()))
                : 0;

            return (
              <Card
                key={b.id}
                className={`p-4 flex gap-4 ${
                  b.status === 'Overdue' || overdueDays > 0 ? 'border-rose-300 bg-rose-50/30' : ''
                }`}
              >
                {g && (
                  <img
                    src={g.photos[0]}
                    alt={g.name}
                    className="h-32 w-24 rounded-xl object-cover object-top border border-[#E5DEC9] shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#A6824E]">{b.id}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <h4 className="font-display text-xl font-semibold text-[#18243A] mt-0.5 truncate">
                      {g?.name || b.garmentId}
                    </h4>
                    <p className="text-xs text-[#6B675E]">
                      {c?.name} · {c?.mobile}
                    </p>
                    <p className="text-[11px] text-[#6B675E] mt-1">
                      Pickup: <strong>{formatDate(b.pickupDate)}</strong> · Return Due:{' '}
                      <strong className={overdueDays > 0 ? 'text-rose-600' : ''}>
                        {formatDate(b.expectedReturnDate)}
                      </strong>
                    </p>
                    {overdueDays > 0 && tab === 'return' && (
                      <p className="text-[11px] font-bold text-rose-700 mt-1 flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> {overdueDays} day(s) overdue · Suggested late fee {formatINR(overdueDays * settings.lateFeePerDay)}
                      </p>
                    )}
                    {tab === 'issue' && bal > 0 && (
                      <p className="text-[11px] font-semibold text-amber-800 mt-1">
                        Balance due at handover: {formatINR(bal)}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {tab === 'issue' && (
                      <Button size="sm" onClick={() => openIssue(b)}>
                        <Send className="h-3.5 w-3.5" /> Inspect & Issue
                      </Button>
                    )}
                    {tab === 'return' && (
                      <Button variant="gold" size="sm" onClick={() => openReturn(b)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Process Return
                      </Button>
                    )}
                    {tab === 'completed' && (
                      <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Returned {formatDate(b.actualReturnDate)} · {b.returnCondition}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Issue Handover Modal */}
      <Modal
        open={!!issueBooking}
        onOpenChange={(o) => !o && setIssueBooking(null)}
        title={`Issue Garment — ${issueBooking?.id}`}
        subtitle="Verify customer identity, condition, handover photos, and settle pending balance."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setIssueBooking(null)}>
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                if (!issueBooking) return;
                issueGarment({
                  bookingId: issueBooking.id,
                  condition: issueCondition,
                  photos: issuePhotos,
                  balanceCollected: issueBalance,
                  paymentMethod: issueMethod,
                  notes: issueNotes,
                });
                setIssueBooking(null);
              }}
            >
              <Send className="h-4 w-4" /> Confirm Issue & Mark Rented
            </Button>
          </>
        }
      >
        {issueBooking && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#FBF9F5] border border-[#EAE2D3] p-3.5 text-xs flex justify-between">
              <div>
                <p className="font-bold text-[#18243A]">
                  {customers.find((c) => c.id === issueBooking.customerId)?.name}
                </p>
                <p className="text-[#6B675E]">
                  ID Verified: {customers.find((c) => c.id === issueBooking.customerId)?.idProofType || 'Aadhaar'} ending{' '}
                  {customers.find((c) => c.id === issueBooking.customerId)?.idProofLast4 || 'XXXX'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[#A6824E]">
                  Deposit: {formatINR(issueBooking.securityDeposit)}
                </p>
                <p className="text-[#6B675E]">Return Due {formatDate(issueBooking.expectedReturnDate)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Handover Condition</Label>
                <Select
                  value={issueCondition}
                  onChange={(e) => setIssueCondition(e.target.value as GarmentCondition)}
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Balance Collected (₹)</Label>
                <Input
                  type="number"
                  value={issueBalance}
                  onChange={(e) => setIssueBalance(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <div>
                <Label>Payment Method</Label>
                <Select
                  value={issueMethod}
                  onChange={(e) => setIssueMethod(e.target.value as PaymentRecord['method'])}
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </Select>
              </div>
            </div>

            <div>
              <Label>Handover Photos</Label>
              <div className="flex flex-wrap gap-2">
                {issuePhotos.map((src, i) => (
                  <img key={i} src={src} alt="handover" className="h-16 w-16 rounded-lg object-cover border" />
                ))}
                <label className="h-16 w-28 rounded-xl border-2 border-dashed border-[#D5CCB9] hover:border-[#C6A16B] flex flex-col items-center justify-center cursor-pointer text-[11px] text-[#6B675E]">
                  <Upload className="h-4 w-4 text-[#A6824E]" />
                  Add Photo
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e, setIssuePhotos)}
                  />
                </label>
              </div>
            </div>

            <div>
              <Label>Handover Notes & Accessories Included</Label>
              <Textarea
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="e.g. Double dupatta, potli bag, garment cover, safety pins..."
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Return Inspection Modal */}
      <Modal
        open={!!returnBooking}
        onOpenChange={(o) => !o && setReturnBooking(null)}
        title={`Process Return — ${returnBooking?.id}`}
        subtitle="Inspect garment condition, log charges if applicable, and queue for dry cleaning."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setReturnBooking(null)}>
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                if (!returnBooking) return;
                returnGarment({
                  bookingId: returnBooking.id,
                  returnDate,
                  condition: returnCondition,
                  photos: returnPhotos,
                  missingAccessories: missingAcc,
                  lateFee,
                  damageCharge,
                  notes: returnNotes,
                  sendToCleaning,
                  cleaningType,
                });
                setReturnBooking(null);
              }}
            >
              <Sparkles className="h-4 w-4" /> Complete Return
            </Button>
          </>
        }
      >
        {returnBooking && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Actual Return Date</Label>
                <Input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
              </div>
              <div>
                <Label>Inspected Condition</Label>
                <Select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as GarmentCondition)}
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Late Return Fee (₹)</Label>
                <Input
                  type="number"
                  value={lateFee}
                  onChange={(e) => setLateFee(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <div>
                <Label>Damage / Repair Charge (₹)</Label>
                <Input
                  type="number"
                  value={damageCharge}
                  onChange={(e) => setDamageCharge(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div>
              <Label>Missing Accessories / Damage Details</Label>
              <Input
                value={missingAcc}
                onChange={(e) => setMissingAcc(e.target.value)}
                placeholder="e.g. None, or missing brooch / torn hem"
              />
            </div>

            <div>
              <Label>Return Inspection Photos</Label>
              <div className="flex flex-wrap gap-2">
                {returnPhotos.map((src, i) => (
                  <img key={i} src={src} alt="return" className="h-16 w-16 rounded-lg object-cover border" />
                ))}
                <label className="h-16 w-28 rounded-xl border-2 border-dashed border-[#D5CCB9] hover:border-[#C6A16B] flex flex-col items-center justify-center cursor-pointer text-[11px] text-[#6B675E]">
                  <Upload className="h-4 w-4 text-[#A6824E]" />
                  Add Photo
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e, setReturnPhotos)}
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl bg-[#FBF9F5] border border-[#EAE2D3] p-3.5 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#18243A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendToCleaning}
                  onChange={(e) => setSendToCleaning(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#18243A]"
                />
                Automatically send garment to Cleaning & Maintenance queue
              </label>
              {sendToCleaning && (
                <Select
                  value={cleaningType}
                  onChange={(e) =>
                    setCleaningType(e.target.value as CleaningRecord['vendorOrType'])
                  }
                >
                  <option value="Premium Dry Cleaner">Premium Dry Cleaner</option>
                  <option value="In-House Dry Clean">In-House Dry Clean</option>
                  <option value="Steam & Press">Steam & Press</option>
                  <option value="Embroidery Repair">Embroidery Repair</option>
                  <option value="Alteration & Tailoring">Alteration & Tailoring</option>
                </Select>
              )}
            </div>

            <div>
              <Label>Inspector Notes</Label>
              <Textarea
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="Stain spots, beadwork check, refund status..."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
