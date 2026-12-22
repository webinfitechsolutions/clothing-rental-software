import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Phone,
  Mail,
  MapPin,
  Edit3,
  Eye,
  Trash2,
  IndianRupee,
  History,
  CreditCard,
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
  ConfirmDialog,
  EmptyState,
} from '@/components/ui/primitives';
import type { Customer } from '@/types';
import { formatDate, formatINR, getBookingBalance } from '@/lib/utils';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    bookings,
    garments,
    payments,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    recordPayment,
  } = useStore();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    city: 'Ahmedabad',
    idProofType: 'Aadhaar' as NonNullable<Customer['idProofType']>,
    idProofLast4: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const getCustomerStats = (customerId: string) => {
    const custBookings = bookings.filter((b) => b.customerId === customerId);
    const pending = custBookings
      .filter((b) => b.status !== 'Cancelled')
      .reduce((s, b) => s + getBookingBalance(b), 0);
    const totalSpent = payments
      .filter((p) => p.customerId === customerId && p.type !== 'Refund')
      .reduce((s, p) => s + p.amount, 0);
    return { count: custBookings.length, pending, totalSpent, custBookings };
  };

  const filtered = useMemo(
    () =>
      customers.filter((c) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      }),
    [customers, search]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      mobile: '+91 ',
      email: '',
      address: '',
      city: 'Ahmedabad',
      idProofType: 'Aadhaar',
      idProofLast4: '',
      notes: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      name: c.name,
      mobile: c.mobile,
      email: c.email,
      address: c.address,
      city: c.city,
      idProofType: c.idProofType || 'Aadhaar',
      idProofLast4: c.idProofLast4 || '',
      notes: c.notes,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Customer name is required';
    if (form.mobile.replace(/\D/g, '').length < 10) errs.mobile = 'Valid 10-digit mobile required';
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    if (editing) {
      updateCustomer(editing.id, form);
    } else {
      addCustomer(form);
    }
    setModalOpen(false);
  };

  const detailStats = detailCustomer ? getCustomerStats(detailCustomer.id) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Client Directory & Ledger"
        title="Customers"
        description="Manage showroom guests, view rental history, monitor outstanding payments, and store fitting notes."
        actions={
          <Button variant="gold" onClick={openAdd}>
            <UserPlus className="h-4 w-4" /> Register Customer
          </Button>
        }
      />

      {/* Search */}
      <Card className="p-3.5">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#8E8A80] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, mobile, email or area..."
            className="pl-10"
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Register a new showroom customer to begin creating bookings."
          action={<Button onClick={openAdd}>Register Customer</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                  <th className="py-3 px-5 text-left font-semibold">Customer</th>
                  <th className="py-3 px-3 text-left font-semibold">Contact</th>
                  <th className="py-3 px-3 text-left font-semibold">Location</th>
                  <th className="py-3 px-3 text-center font-semibold">Rentals</th>
                  <th className="py-3 px-3 text-right font-semibold">Paid Total</th>
                  <th className="py-3 px-3 text-right font-semibold">Pending Balance</th>
                  <th className="py-3 px-5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {filtered.map((c) => {
                  const s = getCustomerStats(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-[#FBF9F5] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[#18243A] text-[#DFC59A] flex items-center justify-center font-display text-sm font-bold shrink-0">
                            {c.name
                              .split(' ')
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <p className="font-semibold text-[#18243A] text-xs">{c.name}</p>
                            <p className="font-mono text-[10px] text-[#8E8A80]">{c.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4A4950]">
                        <p className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-[#C6A16B]" /> {c.mobile}
                        </p>
                        {c.email && (
                          <p className="text-[11px] text-[#8E8A80] flex items-center gap-1 mt-0.5">
                            <Mail className="h-3 w-3" /> {c.email}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#4A4950]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#C6A16B]" /> {c.address}, {c.city}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center text-xs font-bold text-[#18243A]">
                        {s.count}
                      </td>
                      <td className="py-3.5 px-3 text-right text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        {formatINR(s.totalSpent)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-xs whitespace-nowrap">
                        {s.pending > 0 ? (
                          <span className="font-bold text-rose-600">{formatINR(s.pending)}</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">Settled</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Button variant="ghost" size="icon" onClick={() => setDetailCustomer(c)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)}>
                          <Trash2 className="h-4 w-4 text-rose-600" />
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

      {/* Add/Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit ${editing.name}` : 'Register New Customer'}
        subtitle="Capture showroom client details and ID proof summary."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editing ? 'Save Changes' : 'Register Customer'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label required>Full Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Nidhi Patel"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>
            <div>
              <Label required>Mobile Number</Label>
              <Input
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+91 98250 XXXXX"
              />
              {errors.mobile && <p className="text-xs text-rose-600 mt-1">{errors.mobile}</p>}
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
              />
            </div>
            <div>
              <Label>Address / Society</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Shantiniketan Residency, Nikol"
              />
            </div>
            <div>
              <Label>City</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <Label>ID Proof Type</Label>
              <Select
                value={form.idProofType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    idProofType: e.target.value as NonNullable<Customer['idProofType']>,
                  })
                }
              >
                <option value="Aadhaar">Aadhaar</option>
                <option value="PAN">PAN</option>
                <option value="Driving License">Driving License</option>
                <option value="Passport">Passport</option>
              </Select>
            </div>
            <div>
              <Label>ID Last 4 Digits</Label>
              <Input
                value={form.idProofLast4}
                onChange={(e) => setForm({ ...form, idProofLast4: e.target.value.slice(0, 6) })}
                placeholder="e.g. 4821"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Styling & Customer Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Preferred colors, fitting requirements, event notes..."
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Customer Detail Modal */}
      <Modal
        open={!!detailCustomer}
        onOpenChange={(o) => !o && setDetailCustomer(null)}
        title={detailCustomer?.name || ''}
        subtitle={detailCustomer ? `${detailCustomer.id} · ${detailCustomer.mobile}` : ''}
        size="xl"
      >
        {detailCustomer && detailStats && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <Card className="p-3.5 bg-[#FBF9F5]">
                <p className="text-[10px] uppercase tracking-wider text-[#6B675E]">Total Rentals</p>
                <p className="font-display text-3xl font-bold text-[#18243A]">{detailStats.count}</p>
              </Card>
              <Card className="p-3.5 bg-[#FBF9F5]">
                <p className="text-[10px] uppercase tracking-wider text-[#6B675E]">Total Paid</p>
                <p className="font-display text-3xl font-bold text-emerald-700">
                  {formatINR(detailStats.totalSpent)}
                </p>
              </Card>
              <Card className="p-3.5 bg-[#18243A] text-white">
                <p className="text-[10px] uppercase tracking-wider text-[#C6A16B]">Pending Balance</p>
                <p className="font-display text-3xl font-bold text-[#DFC59A]">
                  {formatINR(detailStats.pending)}
                </p>
              </Card>
            </div>

            {detailCustomer.notes && (
              <div className="rounded-xl bg-[#F7F4EE] p-3 text-xs text-[#4A4950]">
                <strong className="text-[#18243A]">Notes:</strong> {detailCustomer.notes}
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8C7B5E] mb-2 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" /> Booking History
              </h4>
              <div className="space-y-2">
                {detailStats.custBookings.length === 0 ? (
                  <p className="text-xs text-[#6B675E]">No bookings yet.</p>
                ) : (
                  detailStats.custBookings.map((b) => {
                    const g = garments.find((x) => x.id === b.garmentId);
                    const bal = getBookingBalance(b);
                    return (
                      <div
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#EAE2D3] bg-white text-xs"
                      >
                        <div className="flex items-center gap-3">
                          {g && (
                            <img
                              src={g.photos[0]}
                              alt={g.name}
                              className="h-11 w-9 rounded-md object-cover object-top"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-[#18243A]">{g?.name || b.garmentId}</p>
                            <p className="text-[11px] text-[#6B675E]">
                              {b.id} · Event {formatDate(b.eventDate)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={b.status} />
                          {bal > 0 && b.status !== 'Cancelled' && (
                            <Button
                              variant="gold"
                              size="sm"
                              onClick={() =>
                                recordPayment({
                                  bookingId: b.id,
                                  customerId: b.customerId,
                                  amount: bal,
                                  type: 'Balance',
                                  method: 'UPI',
                                })
                              }
                            >
                              <IndianRupee className="h-3 w-3" /> Collect {formatINR(bal)}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8C7B5E] mb-2 flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5" /> Payment Ledger
              </h4>
              <div className="space-y-1.5">
                {payments
                  .filter((p) => p.customerId === detailCustomer.id)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-[#FBF9F5] text-xs"
                    >
                      <span>
                        <strong>{p.type}</strong> · {p.method} ({p.bookingId})
                        <span className="text-[#8E8A80] ml-2">{formatDate(p.date)}</span>
                      </span>
                      <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Customer?"
        description={`Remove ${deleteTarget?.name} from the directory? Existing booking records will remain archived.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => deleteTarget && deleteCustomer(deleteTarget.id)}
      />
    </div>
  );
};
