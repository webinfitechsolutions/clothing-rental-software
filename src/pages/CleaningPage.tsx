import React, { useMemo, useState } from 'react';
import {
  Plus,
  Sparkles,
  CheckCircle2,
  Wrench,
  IndianRupee,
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
} from '@/components/ui/primitives';
import {
  CLEANING_STATUSES,
  type CleaningRecord,
  type CleaningStatus,
} from '@/types';
import { formatDate, formatINR, todayISO } from '@/lib/utils';

export const CleaningPage: React.FC = () => {
  const {
    cleaningRecords,
    garments,
    staffUsers,
    settings,
    createCleaningRecord,
    advanceCleaningStatus,
  } = useStore();

  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    garmentId: garments[0]?.id || '',
    cleaningDate: todayISO(),
    status: 'Waiting for Cleaning' as CleaningStatus,
    cost: 500,
    staffMember: settings.currentUserName,
    vendorOrType: 'Premium Dry Cleaner' as CleaningRecord['vendorOrType'],
    notes: '',
  });

  const filtered = useMemo(
    () =>
      cleaningRecords.filter((r) =>
        statusFilter === 'All' ? true : r.status === statusFilter
      ),
    [cleaningRecords, statusFilter]
  );

  const totalCost = cleaningRecords.reduce((s, r) => s + r.cost, 0);
  const inProgress = cleaningRecords.filter(
    (r) => r.status === 'Waiting for Cleaning' || r.status === 'Cleaning in Progress'
  ).length;
  const underRepair = cleaningRecords.filter((r) => r.status === 'Under Repair').length;
  const awaitingQC = cleaningRecords.filter((r) => r.status === 'Quality Check').length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Garment Care & Quality Control"
        title="Cleaning & Maintenance"
        description="Track every returned garment from dry cleaning and embroidery repair through final Quality Check before returning to the showroom rack."
        actions={
          <Button variant="gold" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Log Care Task
          </Button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Cleaning Queue</p>
            <p className="font-display text-3xl font-bold text-[#18243A] mt-0.5">{inProgress}</p>
          </div>
          <Sparkles className="h-6 w-6 text-[#C6A16B]" />
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Under Repair</p>
            <p className="font-display text-3xl font-bold text-rose-700 mt-0.5">{underRepair}</p>
          </div>
          <Wrench className="h-6 w-6 text-rose-500" />
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Awaiting QC</p>
            <p className="font-display text-3xl font-bold text-purple-700 mt-0.5">{awaitingQC}</p>
          </div>
          <CheckCircle2 className="h-6 w-6 text-purple-600" />
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#6B675E] font-semibold">Care Cost Total</p>
            <p className="font-display text-3xl font-bold text-[#A6824E] mt-0.5">{formatINR(totalCost)}</p>
          </div>
          <IndianRupee className="h-6 w-6 text-[#A6824E]" />
        </Card>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...CLEANING_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-all ${
              statusFilter === s
                ? 'bg-[#18243A] text-[#DFC59A] border-[#18243A]'
                : 'bg-white text-[#5A5A60] border-[#E5DEC9] hover:border-[#C6A16B]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Records Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#FBF9F5] text-[10px] uppercase tracking-wider text-[#6B675E]">
                <th className="py-3 px-4 text-left font-semibold">Garment</th>
                <th className="py-3 px-3 text-left font-semibold">Care Type</th>
                <th className="py-3 px-3 text-left font-semibold">Staff</th>
                <th className="py-3 px-3 text-left font-semibold">Date</th>
                <th className="py-3 px-3 text-right font-semibold">Cost</th>
                <th className="py-3 px-3 text-left font-semibold">Pipeline Status</th>
                <th className="py-3 px-4 text-right font-semibold">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE3]">
              {filtered.map((rec) => {
                const g = garments.find((x) => x.id === rec.garmentId);
                return (
                  <tr key={rec.id} className="hover:bg-[#FBF9F5]">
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
                          <p className="font-semibold text-[#18243A] text-xs">{g?.name || rec.garmentId}</p>
                          <p className="font-mono text-[10px] text-[#8E8A80]">
                            {rec.garmentId} · {rec.notes.slice(0, 42)}{rec.notes.length > 42 ? '…' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#4A4950]">{rec.vendorOrType}</td>
                    <td className="py-3 px-3 text-xs text-[#4A4950]">{rec.staffMember}</td>
                    <td className="py-3 px-3 text-xs text-[#6B675E] whitespace-nowrap">
                      {formatDate(rec.cleaningDate)}
                      {rec.completionDate && (
                        <div className="text-[10px] text-emerald-700">
                          Done {formatDate(rec.completionDate)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-semibold text-[#18243A]">
                      {formatINR(rec.cost)}
                    </td>
                    <td className="py-3 px-3">
                      <Select
                        value={rec.status}
                        onChange={(e) =>
                          advanceCleaningStatus(rec.id, e.target.value as CleaningStatus)
                        }
                        className="h-8 text-xs w-[170px]"
                      >
                        {CLEANING_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {rec.status !== 'Available' ? (
                        <Button
                          variant="subtle"
                          size="sm"
                          onClick={() => advanceCleaningStatus(rec.id, 'Available')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Approve QC
                        </Button>
                      ) : (
                        <StatusBadge status="Available" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log New Cleaning / Repair Task */}
      <Modal
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Log Cleaning or Repair Task"
        subtitle="Automatically updates the garment's live showroom availability."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                createCleaningRecord(form);
                setAddOpen(false);
              }}
            >
              Create Task
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>Select Garment</Label>
            <Select
              value={form.garmentId}
              onChange={(e) => setForm({ ...form, garmentId: e.target.value })}
            >
              {garments
                .filter((g) => g.status !== 'Archived')
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id} — {g.name}
                  </option>
                ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Service Type</Label>
              <Select
                value={form.vendorOrType}
                onChange={(e) =>
                  setForm({ ...form, vendorOrType: e.target.value as CleaningRecord['vendorOrType'] })
                }
              >
                <option value="Premium Dry Cleaner">Premium Dry Cleaner</option>
                <option value="In-House Dry Clean">In-House Dry Clean</option>
                <option value="Steam & Press">Steam & Press</option>
                <option value="Embroidery Repair">Embroidery Repair</option>
                <option value="Alteration & Tailoring">Alteration & Tailoring</option>
              </Select>
            </div>
            <div>
              <Label>Initial Status</Label>
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as CleaningStatus })}
              >
                {CLEANING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Assigned Staff</Label>
              <Select
                value={form.staffMember}
                onChange={(e) => setForm({ ...form, staffMember: e.target.value })}
              >
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.name}>{u.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Cost (₹)</Label>
              <Input
                type="number"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })}
              />
            </div>
          </div>
          <div>
            <Label>Care / Repair Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Dry cleaner name, delicate area instructions, button/zipper repair..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
